package com.gamal.quranapp;

import android.content.ComponentName;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import androidx.core.content.ContextCompat;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.Player;
import androidx.media3.session.MediaController;
import androidx.media3.session.SessionToken;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.common.util.concurrent.ListenableFuture;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutionException;
import org.json.JSONException;

@CapacitorPlugin(name = "MediaPlayer")
public class MediaPlayerPlugin extends Plugin {
    private interface ControllerAction {
        void run(MediaController controller);
    }

    private final Handler handler = new Handler(Looper.getMainLooper());
    private ListenableFuture<MediaController> controllerFuture;
    private MediaController controller;

    private final Player.Listener playerListener = new Player.Listener() {
        @Override
        public void onIsPlayingChanged(boolean isPlaying) {
            emitState();
        }

        @Override
        public void onMediaItemTransition(MediaItem mediaItem, int reason) {
            if (mediaItem == null) return;
            JSObject data = new JSObject();
            data.put("mediaId", mediaItem.mediaId);
            notifyListeners("mediaItem", data);
            emitState();
        }

        @Override
        public void onPlaybackStateChanged(int playbackState) {
            emitState();
            if (playbackState == Player.STATE_ENDED) notifyListeners("ended", new JSObject());
        }

        @Override
        public void onPlayerError(androidx.media3.common.PlaybackException error) {
            JSObject data = new JSObject();
            data.put("message", error.getMessage() == null ? "تعذر تشغيل الملف الصوتي." : error.getMessage());
            notifyListeners("error", data);
        }
    };

    private final Runnable positionTicker = new Runnable() {
        @Override
        public void run() {
            if (controller != null) {
                JSObject data = new JSObject();
                data.put("position", Math.max(0, controller.getCurrentPosition()));
                long duration = controller.getDuration();
                data.put("duration", duration < 0 ? 0 : duration);
                data.put("playing", controller.isPlaying());
                MediaItem current = controller.getCurrentMediaItem();
                data.put("mediaId", current == null ? "" : current.mediaId);
                notifyListeners("position", data);
            }
            handler.postDelayed(this, 500);
        }
    };

    @Override
    public void load() {
        connectController();
        handler.post(positionTicker);
    }

    @PluginMethod
    public void play(PluginCall call) {
        JSArray inputItems = call.getArray("items");
        if (inputItems == null || inputItems.length() == 0) {
            call.reject("قائمة التشغيل فارغة.");
            return;
        }
        List<MediaItem> mediaItems = new ArrayList<>();
        try {
            for (int index = 0; index < inputItems.length(); index++) {
                JSObject item = JSObject.fromJSONObject(inputItems.getJSONObject(index));
                String url = item.getString("url");
                if (url == null || url.isEmpty()) throw new IllegalArgumentException("رابط ملف الصوت مفقود.");
                String mediaId = item.getString("id", String.valueOf(index));
                String title = item.getString("title", "تلاوة القرآن الكريم");
                String artist = item.getString("artist", "القرآن الكريم");
                MediaMetadata metadata = new MediaMetadata.Builder()
                    .setTitle(title)
                    .setArtist(artist)
                    .build();
                mediaItems.add(new MediaItem.Builder()
                    .setMediaId(mediaId)
                    .setUri(Uri.parse(url))
                    .setMediaMetadata(metadata)
                    .build());
            }
        } catch (JSONException | IllegalArgumentException error) {
            call.reject("بيانات قائمة التشغيل غير صالحة.", error);
            return;
        }
        int startIndex = Math.max(0, Math.min(call.getInt("index", 0), mediaItems.size() - 1));
        long startPosition = Math.max(0, call.getDouble("position", 0.0).longValue());
        boolean repeat = Boolean.TRUE.equals(call.getBoolean("repeat", false));
        float rate = call.getDouble("rate", 1.0).floatValue();
        if (rate < 0.25f || rate > 4.0f) {
            call.reject("سرعة التشغيل خارج النطاق المسموح.");
            return;
        }
        withController(call, mediaController -> {
            mediaController.setRepeatMode(repeat ? Player.REPEAT_MODE_ONE : Player.REPEAT_MODE_OFF);
            mediaController.setPlaybackSpeed(rate);
            mediaController.setMediaItems(mediaItems, startIndex, startPosition);
            mediaController.prepare();
            mediaController.play();
            call.resolve();
        });
    }

    @PluginMethod
    public void pause(PluginCall call) {
        withController(call, mediaController -> {
            mediaController.pause();
            call.resolve();
        });
    }

    @PluginMethod
    public void resume(PluginCall call) {
        withController(call, mediaController -> {
            mediaController.play();
            call.resolve();
        });
    }

    @PluginMethod
    public void seek(PluginCall call) {
        long position = Math.max(0, call.getDouble("position", 0.0).longValue());
        withController(call, mediaController -> {
            mediaController.seekTo(position);
            call.resolve();
        });
    }

    @PluginMethod
    public void setRate(PluginCall call) {
        double rate = call.getDouble("rate", 1.0);
        if (rate < 0.25 || rate > 4.0) {
            call.reject("سرعة التشغيل خارج النطاق المسموح.");
            return;
        }
        withController(call, mediaController -> {
            mediaController.setPlaybackSpeed((float) rate);
            call.resolve();
        });
    }

    @PluginMethod
    public void setRepeat(PluginCall call) {
        boolean repeat = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        withController(call, mediaController -> {
            mediaController.setRepeatMode(repeat ? Player.REPEAT_MODE_ONE : Player.REPEAT_MODE_OFF);
            call.resolve();
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        withController(call, mediaController -> {
            mediaController.stop();
            call.resolve();
        });
    }

    private void connectController() {
        if (controllerFuture != null) return;
        SessionToken token = new SessionToken(getContext(), new ComponentName(getContext(), QuranPlaybackService.class));
        controllerFuture = new MediaController.Builder(getContext(), token).buildAsync();
        ListenableFuture<MediaController> future = controllerFuture;
        future.addListener(() -> {
            try {
                controller = future.get();
                controller.addListener(playerListener);
            } catch (ExecutionException | InterruptedException error) {
                controllerFuture = null;
                JSObject data = new JSObject();
                data.put("message", error.getMessage() == null ? "تعذر الاتصال بمشغل Android." : error.getMessage());
                notifyListeners("error", data);
            }
        }, ContextCompat.getMainExecutor(getContext()));
    }

    private void withController(PluginCall call, ControllerAction action) {
        connectController();
        ListenableFuture<MediaController> future = controllerFuture;
        future.addListener(() -> {
            try {
                if (controller == null) controller = future.get();
                action.run(controller);
            } catch (ExecutionException | InterruptedException error) {
                call.reject("تعذر الاتصال بمشغل Android.", error);
            }
        }, ContextCompat.getMainExecutor(getContext()));
    }

    private void emitState() {
        if (controller == null) return;
        JSObject data = new JSObject();
        data.put("playing", controller.isPlaying());
        data.put("playWhenReady", controller.getPlayWhenReady());
        notifyListeners("state", data);
    }

    @Override
    protected void handleOnDestroy() {
        handler.removeCallbacks(positionTicker);
        if (controller != null) {
            controller.removeListener(playerListener);
            controller = null;
        }
        if (controllerFuture != null) {
            MediaController.releaseFuture(controllerFuture);
            controllerFuture = null;
        }
        super.handleOnDestroy();
    }
}
