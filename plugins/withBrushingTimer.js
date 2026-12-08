const { withAndroidManifest } = require("expo/config-plugins");

module.exports = function withBrushingTimer(config) {
  return withAndroidManifest(config, (config) => {
    const application = config.modResults.manifest.application?.[0];
    if (!application) {
      throw new Error("No se encontro el elemento application en AndroidManifest.xml");
    }

    application.service ??= [];
    const serviceName = "expo.modules.brushingtimer.BrushingTimerService";
    if (
      !application.service.some(
        (service) => service.$?.["android:name"] === serviceName,
      )
    ) {
      application.service.push({
        $: {
          "android:name": serviceName,
          "android:exported": "false",
          "android:foregroundServiceType": "shortService",
        },
      });
    }

    return config;
  });
};
