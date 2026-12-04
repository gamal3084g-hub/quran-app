package com.gamal.quranapp;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin(name = "ApkInstaller")
public class ApkInstallerPlugin extends Plugin {
    private static final String UPDATE_DIRECTORY = "updates";
    private static final String APK_FILE_NAME = "app-debug.apk";

    @PluginMethod
    public void downloadApk(PluginCall call) {
        String downloadUrl = call.getString("url");
        if (downloadUrl == null || downloadUrl.isEmpty()) {
            call.reject("رابط التحديث غير متاح.");
            return;
        }

        new Thread(() -> {
            HttpURLConnection connection = null;
            File partialFile = null;
            try {
                URL url = new URL(downloadUrl);
                if (!"https".equalsIgnoreCase(url.getProtocol())
                    || !"github.com".equalsIgnoreCase(url.getHost())) {
                    throw new IllegalArgumentException("مصدر ملف التحديث غير موثوق.");
                }

                File updateDirectory = new File(getContext().getCacheDir(), UPDATE_DIRECTORY);
                if (!updateDirectory.exists() && !updateDirectory.mkdirs()) {
                    throw new IllegalStateException("تعذر تجهيز مساحة تنزيل التحديث.");
                }
                File apkFile = new File(updateDirectory, APK_FILE_NAME);
                partialFile = new File(updateDirectory, APK_FILE_NAME + ".part");
                if (partialFile.exists() && !partialFile.delete()) {
                    throw new IllegalStateException("تعذر استبدال تنزيل التحديث السابق.");
                }

                connection = (HttpURLConnection) url.openConnection();
                connection.setConnectTimeout(30000);
                connection.setReadTimeout(60000);
                connection.setInstanceFollowRedirects(true);
                connection.setRequestProperty("Accept", "application/octet-stream");
                connection.setRequestProperty("User-Agent", "QuranApp-Android-Updater");
                int responseCode = connection.getResponseCode();
                if (responseCode != HttpURLConnection.HTTP_OK) {
                    throw new IllegalStateException("تعذر تنزيل التحديث (HTTP " + responseCode + ").");
                }
                String finalHost = connection.getURL().getHost();
                if (!"github.com".equalsIgnoreCase(finalHost)
                    && !"release-assets.githubusercontent.com".equalsIgnoreCase(finalHost)
                    && !"objects.githubusercontent.com".equalsIgnoreCase(finalHost)) {
                    throw new IllegalArgumentException("تم تحويل التنزيل إلى مصدر غير موثوق.");
                }

                long totalBytes = Math.max(0, connection.getContentLength());
                long downloadedBytes = 0;
                long lastProgressTime = 0;
                byte[] buffer = new byte[65536];
                try (InputStream input = new BufferedInputStream(connection.getInputStream());
                     BufferedOutputStream output = new BufferedOutputStream(new FileOutputStream(partialFile))) {
                    int count;
                    while ((count = input.read(buffer)) != -1) {
                        output.write(buffer, 0, count);
                        downloadedBytes += count;
                        long currentTime = System.currentTimeMillis();
                        if (currentTime - lastProgressTime >= 150) {
                            notifyDownloadProgress(downloadedBytes, totalBytes);
                            lastProgressTime = currentTime;
                        }
                    }
                }
                if (apkFile.exists() && !apkFile.delete()) {
                    throw new IllegalStateException("تعذر استبدال ملف التحديث السابق.");
                }
                if (!partialFile.renameTo(apkFile)) {
                    throw new IllegalStateException("تعذر حفظ ملف التحديث.");
                }
                notifyDownloadProgress(downloadedBytes, totalBytes);
                JSObject result = new JSObject();
                result.put("downloaded", true);
                result.put("bytes", downloadedBytes);
                call.resolve(result);
            } catch (Exception error) {
                if (partialFile != null && partialFile.exists()) partialFile.delete();
                call.reject("تعذر تنزيل تحديث التطبيق.", error);
            } finally {
                if (connection != null) connection.disconnect();
            }
        }, "apk-update-download").start();
    }

    @PluginMethod
    public void installDownloadedApk(PluginCall call) {
        File apkFile = new File(new File(getContext().getCacheDir(), UPDATE_DIRECTORY), APK_FILE_NAME);
        if (!apkFile.isFile()) {
            call.reject("ملف التحديث غير موجود. أعد تنزيله أولًا.");
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            && !getContext().getPackageManager().canRequestPackageInstalls()) {
            Intent permissionIntent = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + getContext().getPackageName())
            );
            permissionIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(permissionIntent);
            JSObject result = new JSObject();
            result.put("permissionRequired", true);
            call.resolve(result);
            return;
        }

        try {
            Uri apkUri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                apkFile
            );
            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(installIntent);
            JSObject result = new JSObject();
            result.put("permissionRequired", false);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("تعذر فتح مثبت تحديث التطبيق.", error);
        }
    }

    private void notifyDownloadProgress(long downloadedBytes, long totalBytes) {
        JSObject progress = new JSObject();
        progress.put("loaded", downloadedBytes);
        progress.put("total", totalBytes);
        progress.put("percent", totalBytes > 0
            ? Math.min(100, Math.round((downloadedBytes * 100.0) / totalBytes))
            : 0);
        new Handler(Looper.getMainLooper()).post(() -> notifyListeners("downloadProgress", progress));
    }
}
