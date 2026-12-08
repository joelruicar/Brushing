# Brushing

Aplicación móvil creada con Expo y React Native.

## Requisitos

- Node.js y npm.
- Para generar un APK con Expo Build, una cuenta de [Expo](https://expo.dev/signup).

## Instalar y ejecutar en desarrollo

```bash
npm install
npx expo run:android
```

El temporizador en segundo plano usa un servicio nativo de Android, por lo que no funciona en Expo Go. `expo run:android` genera la carpeta nativa si hace falta, compila e instala la app en un dispositivo o emulador conectado. Para iniciar Metro por separado en ejecuciones posteriores:

```bash
npx expo start --dev-client
```

Al iniciar el temporizador, permite las notificaciones para ver su cuenta atrás persistente. Android detendrá el servicio si se fuerza la detención de la app desde los ajustes del sistema.

## Generar y descargar un APK

Expo Build genera el APK en la nube. El APK se puede instalar directamente en un dispositivo Android; no hay un APK precompilado incluido en este repositorio.

1. Inicia sesión en Expo:

   ```bash
   npx eas-cli@latest login
   ```

2. Configura el proyecto para EAS Build:

   ```bash
   npx eas-cli@latest build:configure
   ```

   Abre el `eas.json` que se genere y asegúrate de que incluya estos perfiles. Si no se genera el archivo, créalo en la raíz del proyecto:

   ```json
   {
     "build": {
       "preview": {
         "distribution": "internal",
         "android": {
           "buildType": "apk"
         }
       },
       "production": {
         "android": {
           "buildType": "app-bundle"
         }
       }
     }
   }
   ```

3. Genera el APK:

   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```

4. Cuando termine la compilación, abre el enlace de la compilación que muestra la terminal o entra en [expo.dev](https://expo.dev), abre el proyecto y descarga el APK desde los detalles de la compilación. También puedes consultar las compilaciones recientes con:

   ```bash
   npx eas-cli@latest build:list --platform android --limit 1
   ```

5. Descarga el APK en el ordenador desde el enlace de Expo.

## Compilar el APK localmente (sin la cola de Expo)

También puedes compilar el APK en tu ordenador. Necesitas Java y el Android SDK configurados. Si no tienes la carpeta `android/` (no se incluye en el repositorio), genérala primero:

```bash
npx expo prebuild --platform android
```

Compila la variante release con Gradle:

```bash
cd android
./gradlew assembleRelease
cd ..
```

El APK se genera en `android/app/build/outputs/apk/release/app-release.apk`. En este proyecto la variante release usa la clave de depuración, así que sirve para pruebas e instalación directa, pero no para publicar en Google Play.

### Pasar el APK al teléfono por cable USB

Puedes transferir tanto el APK descargado desde Expo como el compilado localmente.

#### Copiarlo desde el explorador de archivos

1. Conecta el teléfono desbloqueado al ordenador con un cable USB.
2. En la notificación USB del teléfono, selecciona **Transferencia de archivos**.
3. Desde el explorador de archivos del ordenador, copia el APK a la carpeta `Download` del teléfono.
4. Desconecta el teléfono, abre la aplicación **Archivos** o **Files**, busca el APK en `Download` y tócalo para instalarlo.
5. Si Android lo solicita, permite la instalación de aplicaciones desde esa aplicación de archivos.

#### Instalarlo con ADB

Instala Android Platform Tools, activa **Depuración USB** en el teléfono y acepta el aviso de autorización al conectarlo. Desde la raíz del proyecto:

```bash
adb devices
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

Si vas a instalar un APK descargado de Expo, sustituye la ruta por la ubicación de ese archivo. Si Android informa que la firma no coincide con una versión instalada, desinstala la versión anterior antes de instalar esta; al hacerlo se borran sus datos.

## Publicar en Google Play

Para subir la aplicación a Google Play, genera un Android App Bundle (AAB), que es el formato de publicación habitual:

```bash
npx eas-cli@latest build --platform android --profile production
```

Descarga el `.aab` desde los detalles de la compilación y súbelo a Google Play Console. Necesitas una cuenta de desarrollador de Google Play para publicar la aplicación.

## Más información

- [Documentación de Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/)
- [Crear compilaciones con Expo](https://docs.expo.dev/build/setup/)
- [Generar APKs con Expo](https://docs.expo.dev/build-reference/apk/)
