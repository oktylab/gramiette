package io.github.oktylab.gramiette;

import static androidx.camera.core.CameraSelector.DEFAULT_BACK_CAMERA;
import static androidx.camera.core.CameraSelector.DEFAULT_FRONT_CAMERA;

import android.util.Size;
import androidx.activity.ComponentActivity;
import androidx.camera.core.Camera;
import androidx.camera.core.CameraInfoUnavailableException;
import androidx.camera.core.Preview;
import androidx.camera.core.TorchState;
import androidx.camera.core.UseCase;
import androidx.camera.core.resolutionselector.ResolutionSelector;
import androidx.camera.core.resolutionselector.ResolutionStrategy;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.core.content.ContextCompat;
import com.google.common.util.concurrent.ListenableFuture;
import java.util.concurrent.ExecutionException;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class ScanCamera {
    private final ComponentActivity activity;
    private final ScanScreen screen;
    private final Preview preview = new Preview.Builder().build();
    private final UseCase purpose;
    private ProcessCameraProvider cameras;
    private Camera camera;
    private boolean showsFront;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ScanCamera(ComponentActivity activity, Preview.SurfaceProvider picture, UseCase purpose, ScanScreen screen) {
        this.activity = activity;
        this.purpose = purpose;
        this.screen = screen;
        preview.setSurfaceProvider(picture);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void open() {
        ListenableFuture<ProcessCameraProvider> starting = ProcessCameraProvider.getInstance(activity);
        starting.addListener(() -> {
            try {
                cameras = starting.get();
                show(!cameras.hasCamera(DEFAULT_BACK_CAMERA));
            } catch (ExecutionException | InterruptedException | CameraInfoUnavailableException e) {
                screen.onNoCamera();
            }
        }, ContextCompat.getMainExecutor(activity));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void turn() {
        show(!showsFront);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void switchLight() {
        camera.getCameraControl().enableTorch(!isLit(camera.getCameraInfo().getTorchState().getValue()));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void show(boolean front) {
        if (activity.isDestroyed()) return;
        showsFront = front;
        try {
            if (camera != null) camera.getCameraInfo().getTorchState().removeObservers(activity);
            cameras.unbindAll();
            camera = cameras.bindToLifecycle(activity, front ? DEFAULT_FRONT_CAMERA : DEFAULT_BACK_CAMERA, preview, purpose);
            boolean hasBoth = cameras.hasCamera(DEFAULT_BACK_CAMERA) && cameras.hasCamera(DEFAULT_FRONT_CAMERA);
            screen.onCamera(camera.getCameraInfo().hasFlashUnit(), hasBoth);
            camera.getCameraInfo().getTorchState().observe(activity, (state) -> screen.onLight(isLit(state)));
        } catch (CameraInfoUnavailableException | IllegalArgumentException | IllegalStateException e) {
            screen.onNoCamera();
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static boolean isLit(Integer torch) {
        return torch != null && torch == TorchState.ON;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static ResolutionSelector closestTo(Size size) {
        int whenMissing = ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER;
        return new ResolutionSelector.Builder().setResolutionStrategy(new ResolutionStrategy(size, whenMissing)).build();
    }
}
