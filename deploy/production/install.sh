#!/bin/sh
# Install this reviewed operator release once, from a pinned source revision.
set -eu
cd "$(dirname "$0")"
test "$(id -u)" = 0
test -L /srv/mythra/current
python3 -B test_rollback.py
install -d -m755 /opt/mythra-publish
install -m644 release.py build.py /opt/mythra-publish/
install -m644 mythra-publish.timer mythra-publish.service /etc/systemd/system/
systemctl daemon-reload
python3 -I /opt/mythra-publish/release.py check
