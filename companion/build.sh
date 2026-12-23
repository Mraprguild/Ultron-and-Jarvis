#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
B="${BUILD_TOOLS:-../sdk/android-15}"
A="${ANDROID_JAR:-../sdk/android-35/android.jar}"
mkdir -p out/classes out/dex
"$B/aapt2" compile --dir res -o out/res.zip
"$B/aapt2" link --manifest AndroidManifest.xml -I "$A" -o out/app.apk out/res.zip
if command -v javac >/dev/null;then
 javac -encoding UTF-8 -source 8 -target 8 -classpath "$A" -d out/classes src/online/ottguild/ultron/Main.java
else
 java -jar ../sdk/ecj.jar -1.8 -encoding UTF-8 -proc:none -classpath "$A" -d out/classes src/online/ottguild/ultron/Main.java
fi
"$B/d8" --lib "$A" --min-api 26 --output out/dex out/classes/online/ottguild/ultron/*.class
zip -qj out/app.apk out/dex/classes.dex
"$B/zipalign" -f 4 out/app.apk out/aligned.apk
if [ ! -f signing.p12 ];then
 keytool -genkeypair -keystore signing.p12 -storepass:env SIGN_PASS -keypass:env SIGN_PASS -alias ultron -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Ultron Companion Local Build'
fi
"$B/apksigner" sign --ks signing.p12 --ks-pass env:SIGN_PASS --out out/Ultron-Jarvis-3.7.0.apk out/aligned.apk
"$B/apksigner" verify --verbose out/Ultron-Jarvis-3.7.0.apk
