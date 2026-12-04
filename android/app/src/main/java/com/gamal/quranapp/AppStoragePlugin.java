package com.gamal.quranapp;

import android.os.StatFs;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AppStorage")
public class AppStoragePlugin extends Plugin {
    @PluginMethod
    public void getAvailableBytes(PluginCall call) {
        StatFs storage = new StatFs(getContext().getFilesDir().getAbsolutePath());
        JSObject result = new JSObject();
        result.put("availableBytes", storage.getAvailableBytes());
        call.resolve(result);
    }
}
