package io.github.oktylab.gramiette;

import android.content.Context;
import android.util.Log;
import android.util.Size;
import androidx.annotation.NonNull;
import androidx.camera.core.ImageCapture;
import androidx.camera.core.ImageCaptureException;
import androidx.core.content.ContextCompat;
import java.io.File;
import java.util.function.Consumer;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class PhotoTaker {

    final ImageCapture photos =
        new ImageCapture.Builder().setResolutionSelector(ScanCamera.closestTo(new Size(1600, 1200))).build();
    private final Context context;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    PhotoTaker(Context context) {
        this.context = context;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void take(Consumer<File> onTaken, Runnable onFailed) {
        File file = new File(context.getCacheDir(), "photo.jpg");
        ImageCapture.OutputFileOptions into = new ImageCapture.OutputFileOptions.Builder(file).build();
        photos.takePicture(into, ContextCompat.getMainExecutor(context), new ImageCapture.OnImageSavedCallback() {
            @Override
            public void onImageSaved(@NonNull ImageCapture.OutputFileResults saved) {
                onTaken.accept(file);
            }

            @Override
            public void onError(@NonNull ImageCaptureException e) {
                Log.w("Gramiette", "the photo was not taken", e);
                onFailed.run();
            }
        });
    }
}
