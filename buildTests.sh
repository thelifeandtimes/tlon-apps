set -eu
export PATH="$ANDROID_HOME/build-tools/37.0.0:$PATH"
jar="$ANDROID_HOME/platforms/android-37.0/android.jar"
base="$PWD"
mkdir -p probe/dex probe/classes
cat >probe/AndroidManifest.xml <<'TEST'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="io.tlon.foldtests">
  <uses-sdk android:minSdkVersion="28" android:targetSdkVersion="35"/>
  <application android:label="Passport tests" android:debuggable="true"/>
  <instrumentation android:name="io.tlon.foldtests.PassportTest" android:targetPackage="io.tlon.groups.preview"/>
</manifest>
TEST
javac -source 11 -target 11 -cp "$jar" -d probe/classes PassportTest.java
d8 --lib "$jar" --min-api 28 --output probe/dex probe/classes/io/tlon/foldtests/*.class
aapt2 link --manifest probe/AndroidManifest.xml -I "$jar" -o probe/runner.apk
(cd probe/dex; zip -q ../runner.apk classes.dex)
key="$base/apps/tlon-mobile/android/app/debug.keystore"
apksigner sign --ks "$key" --ks-key-alias androiddebugkey --ks-pass pass:android --out test.apk probe/runner.apk
sed -i "s/require('.\/App.main')/require('.\/App.passport')/" apps/tlon-mobile/src/App.tsx
sed -i 's/^function ShipPicker(/export function ShipPicker(/' apps/tlon-mobile/src/components/ShipSwitcher.tsx
mkdir -p probe/assets
(cd apps/tlon-mobile; NODE_ENV=production node ../../node_modules/expo/bin/cli export:embed --entry-file "$PWD/index.tsx" --platform android --dev false --minify false --bundle-output "$base/probe/raw.js" --max-workers 3)
node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -O -emit-binary -out probe/assets/index.android.bundle probe/raw.js 2>probe/hermes-notes || { tail -50 probe/hermes-notes; exit 1; }
unzip -l client/app-preview-release.apk | grep 'index.android.bundle' | head
cp client/app-preview-release.apk probe/src.apk
(cd probe; zip -q -d src.apk 'assets/index.android.bundle' 'META-INF/*.SF' 'META-INF/*.RSA' 'META-INF/*.MF' && zip -q -0 src.apk assets/index.android.bundle)
zipalign -P 16 -f 4 probe/src.apk probe/aligned.apk
apksigner sign --ks "$key" --ks-key-alias androiddebugkey --ks-pass pass:android --out client.apk probe/aligned.apk
apksigner verify client.apk
apksigner verify test.apk
