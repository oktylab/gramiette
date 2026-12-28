package io.github.oktylab.portion;

import static android.view.View.GONE;
import static android.view.View.VISIBLE;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.ImageButton;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.camera.view.PreviewView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import java.io.File;
import java.util.List;
import zxingcpp.BarcodeReader;

/**
 * The camera's screen (res/layout/scan.xml). It closes itself with the first barcode it reads, or, opened with
 * a shutter, with the photo that was taken, or with what stands in the way of a picture. A picture it looks for a
 * code in never leaves it.
 */
public class ScanActivity extends AppCompatActivity implements ScanScreen {

    // what it is opened with
    static final String FORMATS = "formats";
    static final String LIGHT_LABEL = "light";
    static final String TURN_LABEL = "turn";
    /** a photo is wanted, no code */
    static final String SHUTTER_LABEL = "shutter";
    // what it answers: a code and its format, the path of a photo, a problem, or nothing when the person closed it
    static final String CODE = "code";
    static final String FORMAT = "format";
    static final String PHOTO = "photo";
    static final String PROBLEM = "problem";

    private ImageButton light;
    private ImageButton turn;
    private ImageButton shutter;
    private ScanCamera camera;
    /** null when a photo is taken */
    private CodeReader reader;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.scan);
        keepInsideBars(findViewById(R.id.scan_controls));

        shutter = findViewById(R.id.scan_shutter);
        camera = getIntent().hasExtra(SHUTTER_LABEL) ? forPhoto() : forCode();

        findViewById(R.id.scan_close).setOnClickListener((button) -> finish());
        light = findViewById(R.id.scan_light);
        light.setContentDescription(getIntent().getStringExtra(LIGHT_LABEL));
        light.setOnClickListener((button) -> camera.switchLight());
        turn = findViewById(R.id.scan_turn);
        turn.setContentDescription(getIntent().getStringExtra(TURN_LABEL));
        turn.setOnClickListener((button) -> camera.turn());

        // answered at once, without a question, when it was allowed before
        registerForActivityResult(new ActivityResultContracts.RequestPermission(), (isAllowed) -> {
            if (isAllowed) camera.open();
            else fail("camera permission denied");
        }).launch(Manifest.permission.CAMERA);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (reader != null) reader.close();
    }

    @Override
    public void onCamera(boolean hasLight, boolean hasOther) {
        light.setVisibility(hasLight ? VISIBLE : GONE);
        turn.setVisibility(hasOther ? VISIBLE : GONE);
        shutter.setVisibility(reader == null ? VISIBLE : GONE);
    }

    @Override
    public void onLight(boolean isOn) {
        light.setSelected(isOn);
    }

    @Override
    public void onNoCamera() {
        fail("camera not available");
    }

    private ScanCamera forCode() {
        List<String> formats = getIntent().getStringArrayListExtra(FORMATS);
        reader = new CodeReader(formats, this::answer);
        PreviewView picture = findViewById(R.id.scan_picture);
        return new ScanCamera(this, picture.getSurfaceProvider(), reader.pictures, this);
    }

    private ScanCamera forPhoto() {
        PhotoTaker taker = new PhotoTaker(this);
        shutter.setContentDescription(getIntent().getStringExtra(SHUTTER_LABEL));
        shutter.setOnClickListener((button) -> {
            button.setEnabled(false);
            taker.take(this::answer, () -> fail("photo not taken"));
        });
        findViewById(R.id.scan_frame).setVisibility(GONE);
        PreviewView picture = findViewById(R.id.scan_picture);
        // all that will be on the photo
        picture.setScaleType(PreviewView.ScaleType.FIT_CENTER);
        return new ScanCamera(this, picture.getSurfaceProvider(), taker.photos, this);
    }

    private void answer(File photo) {
        close(RESULT_OK, new Intent().putExtra(PHOTO, photo.getPath()));
    }

    private void answer(BarcodeReader.Result code) {
        Intent answer = new Intent().putExtra(CODE, code.getText()).putExtra(FORMAT, code.getFormat().name());
        runOnUiThread(() -> close(RESULT_OK, answer));
    }

    private void fail(String problem) {
        close(RESULT_CANCELED, new Intent().putExtra(PROBLEM, problem));
    }

    private void close(int result, Intent answer) {
        if (isFinishing()) return;
        setResult(result, answer);
        finish();
    }

    /** The picture goes to every edge of the phone; the buttons keep clear of its bars and its camera hole. */
    private static void keepInsideBars(View controls) {
        ViewCompat.setOnApplyWindowInsetsListener(controls, (view, insets) -> {
            Insets taken = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            view.setPadding(taken.left, taken.top, taken.right, taken.bottom);
            return insets;
        });
    }
}
