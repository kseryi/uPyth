// Плитка «esp01»: профіль плати з esp-profiles.js; блоки і прошивка — спільні з ESP32 (requires).
registerExtension('esp01', function (ctx) {
    const profile = window.EspProfiles && window.EspProfiles.PROFILES['esp01'];
    if (!profile) return { colour: '#16a34a', categoryXml: '', startBlocksXml: '' };
    return {
        colour: '#16a34a',
        categoryXml: window.EspProfiles.defineBlocks(ctx, profile, '#16a34a'),
        startBlocksXml: '',
        panel: window.EspProfiles.makePanel(profile),
    };
});
