#!/bin/sh
# Builds the website from origin/develop and (re)starts it under launchd as com.quant.pennymirror.web (web issue #4).
# The first run also installs the LaunchAgent; every later run is a redeploy. Run it from this repository:
#   ./deploy/deploy.sh
# Each build is a fresh export of origin/develop in its own folder under releases/, so the site keeps serving the
# build before until the new one is ready, and the service does not depend on which branch this checkout is on. The
# port and PENNY_API_URL come from deploy/launchd/com.quant.pennymirror.web.plist, so the build and the service read
# the same API. If the new build does not answer, the site goes back to the build before.
# It does not run the tests: run them before merging into develop.
set -eu
label=com.quant.pennymirror.web
repo=$(cd "$(dirname "$0")/.." && pwd)
template="$repo/deploy/launchd/$label.plist"
app="$HOME/Library/Application Support/penny-mirror-web"
logs="$HOME/Library/Logs/penny-mirror"
agent="$HOME/Library/LaunchAgents/$label.plist"
domain="gui/$(id -u)"

setting() { plutil -extract "EnvironmentVariables.$1" raw -o - "$template"; }
loaded() { launchctl print "$domain/$label" >/dev/null 2>&1; }
pid_of() { launchctl print "$domain/$label" 2>/dev/null | awk '$1 == "pid" { print $3 }'; }

api=$(setting PENNY_API_URL)
port=$(setting PORT)
if ! node=$(command -v node); then
    echo "Node.js is not installed." >&2
    exit 1
fi

# The build prerenders pages from the API, so the API has to answer.
if ! curl -fsS -o /dev/null --max-time 10 "$api/api/v1/movers/dates"; then
    echo "The website API does not answer at $api; deploy it first (penny_mirror_backend: ./deploy/deploy.sh)." >&2
    exit 1
fi

git -C "$repo" fetch -q origin develop
commit=$(git -C "$repo" rev-parse --short origin/develop)
name="$(date +%Y%m%d-%H%M%S)-$commit"
release="$app/releases/$name"
mkdir -p "$release" "$logs"
git -C "$repo" archive origin/develop | tar -x -C "$release"
echo "Building origin/develop ($commit) in $release ..."
if ! (cd "$release" && npm ci --no-audit --no-fund --loglevel=error && PENNY_API_URL="$api" npm run build); then
    rm -rf "$release"
    echo "The build failed; the site keeps running the build before." >&2
    exit 1
fi

# Another server on the port (an npm start run by hand, say) would keep the site from starting: wait for it to be
# stopped, so the site is down only for the moment between the two.
old_pid=$(pid_of)
waited=0
while other=$(lsof -tiTCP:"$port" -sTCP:LISTEN | grep -vx "${old_pid:-none}" | head -n 1); [ -n "$other" ]; do
    if [ "$waited" -eq 0 ]; then
        echo "Port $port is taken by process $other ($(ps -o command= -p "$other" | cut -c1-60)); stop it, and this deploy goes on." >&2
    fi
    waited=$((waited + 1))
    if [ "$waited" -gt 600 ]; then
        rm -rf "$release"
        echo "Port $port is still taken; gave up." >&2
        exit 1
    fi
    sleep 1
done

old_release=$(readlink "$app/current" || true)
ln -sfn "releases/$name" "$app/current"
mkdir -p "$(dirname "$agent")"
sed -e "s|@HOME@|$HOME|g" -e "s|@NODE@|$node|g" "$template" > "$agent.new"
if loaded && cmp -s "$agent.new" "$agent"; then
    rm "$agent.new"
    launchctl kickstart -k "$domain/$label"
else
    # A first install, or a changed plist: launchd reads the plist only when it loads the job. It lets go of the job
    # a moment after bootout returns, and loading it again before that fails.
    launchctl bootout "$domain/$label" 2>/dev/null || true
    tries=0
    while loaded && [ "$tries" -lt 30 ]; do
        tries=$((tries + 1))
        sleep 1
    done
    mv "$agent.new" "$agent"
    tries=0
    until launchctl bootstrap "$domain" "$agent"; do
        tries=$((tries + 1))
        if [ "$tries" -ge 5 ]; then
            echo "launchd did not load $agent." >&2
            exit 1
        fi
        sleep 2
    done
fi

# Wait for the new process (not the one just stopped), then for the home page. Redirects are followed, so one that
# loops counts as not answering.
tries=0
while pid=$(pid_of); [ -z "$pid" ] || [ "$pid" = "$old_pid" ]; do
    tries=$((tries + 1))
    if [ "$tries" -gt 30 ]; then break; fi
    sleep 1
done
url="http://127.0.0.1:$port/"
if curl -fs -o /dev/null -L --max-redirs 5 --retry-connrefused --retry 60 --retry-delay 1 --retry-max-time 90 "$url"; then
    echo "$commit deployed $(date '+%Y-%m-%d %H:%M:%S %Z')" > "$app/deployed.txt"
    for dir in "$app"/releases/*; do
        [ "$dir" = "$release" ] || rm -rf "$dir"
    done
    echo "The site runs origin/develop $commit on port $port, reading $api. Log: $logs/web.log"
else
    echo "The new build does not answer at $url; see $logs/web.log." >&2
    if [ -n "$old_release" ]; then
        ln -sfn "$old_release" "$app/current"
        launchctl kickstart -k "$domain/$label"
        echo "Went back to the build before ($old_release)." >&2
    else
        launchctl bootout "$domain/$label" 2>/dev/null || true
        rm -f "$agent" "$app/current"
        echo "No build ran before it, so the site is left uninstalled." >&2
    fi
    rm -rf "$release"
    exit 1
fi
