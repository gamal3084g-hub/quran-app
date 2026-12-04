package com.gamal.quranapp;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AdhanSettingsPlugin.class);
        registerPlugin(ApkInstallerPlugin.class);
        registerPlugin(AppStoragePlugin.class);
        registerPlugin(MediaPlayerPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
