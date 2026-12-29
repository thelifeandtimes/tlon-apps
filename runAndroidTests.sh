set -eu
mkdir -p evidence
adb install -r -g client.apk
adb install -r test.apk
timeout 780s adb shell am instrument -w io.tlon.foldtests/.PassportTest | tee evidence/runner.log
adb logcat -d ReactNativeJS:V ReactNative:V AndroidRuntime:E PassportTest:I '*:S' >evidence/android.log
adb pull /sdcard/Android/data/io.tlon.groups.preview/files/passport evidence/ || true
grep -E 'PASSPORT|TEST_|PassportTest|AndroidRuntime|Exception|Error:' evidence/android.log | tail -65 | cut -c1-240
grep -q 'Finished passport test' evidence/runner.log
test -s evidence/passport/boot.png

grep -q TEST_SEEDED evidence/android.log
! grep -E "E AndroidRuntime|W PassportTest: NOT FOUND|W PassportTest: UNEXPECTED PANEL" evidence/android.log
