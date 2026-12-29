package io.github.oktylab.portion;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import java.util.Locale;

/** Says a few words with the phone's own voice; music gets quieter for as long as that takes. */
final class RouteVoice {

    private static final AudioAttributes HOW = new AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
        .build();

    private final AudioManager audio;
    private final TextToSpeech voice;
    private boolean isReady;
    private String waiting;
    private AudioFocusRequest quiet;

    RouteVoice(Context context, String language) {
        audio = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        voice = new TextToSpeech(context.getApplicationContext(), (status) -> began(status, language));
    }

    void say(String words) {
        if (words.isEmpty()) return;
        if (!isReady) {
            waiting = words;
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            quiet = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(HOW).build();
            audio.requestAudioFocus(quiet);
        }
        voice.speak(words, TextToSpeech.QUEUE_ADD, null, "route");
    }

    void end() {
        voice.shutdown();
        louder();
    }

    private void began(int status, String language) {
        if (status != TextToSpeech.SUCCESS) return;
        voice.setLanguage(Locale.forLanguageTag(language));
        voice.setAudioAttributes(HOW);
        voice.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String id) {}

            @Override
            public void onDone(String id) {
                louder();
            }

            @Override
            public void onError(String id) {
                louder();
            }
        });
        isReady = true;
        if (waiting != null) say(waiting);
        waiting = null;
    }

    private void louder() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && quiet != null) audio.abandonAudioFocusRequest(quiet);
    }
}
