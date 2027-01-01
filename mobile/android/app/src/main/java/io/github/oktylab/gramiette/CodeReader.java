package io.github.oktylab.gramiette;

import android.util.Log;
import android.util.Size;
import androidx.annotation.NonNull;
import androidx.camera.core.ImageAnalysis;
import androidx.camera.core.ImageProxy;
import java.util.EnumSet;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Consumer;
import java.util.stream.Collectors;
import zxingcpp.BarcodeReader;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class CodeReader implements ImageAnalysis.Analyzer {

    final ImageAnalysis pictures =
        new ImageAnalysis.Builder().setResolutionSelector(ScanCamera.closestTo(new Size(1280, 720))).build();
    private final ExecutorService thread = Executors.newSingleThreadExecutor();
    private final BarcodeReader reader = new BarcodeReader();
    private final Consumer<BarcodeReader.Result> onCode;
    private boolean hasCode;
    private boolean hasFailed;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    CodeReader(List<String> formats, Consumer<BarcodeReader.Result> onCode) {
        this.onCode = onCode;
        BarcodeReader.Options options = reader.getOptions();
        options.setFormats(formats.stream().map(BarcodeReader.Format::valueOf)
            .collect(Collectors.toCollection(() -> EnumSet.noneOf(BarcodeReader.Format.class))));
        options.setTryRotate(true);
        options.setTryDownscale(true);
        options.setTryHarder(true);
        pictures.setAnalyzer(thread, this);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void close() {
        thread.shutdown();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Override
    public void analyze(@NonNull ImageProxy picture) {
        try (picture) {
            if (hasCode) return;
            reader.read(picture).stream().filter(CodeReader::isWhole).findFirst().ifPresent((code) -> {
                hasCode = true;
                onCode.accept(code);
            });
        } catch (RuntimeException e) {
            if (!hasFailed) Log.w("Gramiette", "a picture the barcode reader could not read", e);
            hasFailed = true;
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static boolean isWhole(BarcodeReader.Result code) {
        return code.getError() == null && code.getText() != null && !code.getText().isEmpty();
    }
}
