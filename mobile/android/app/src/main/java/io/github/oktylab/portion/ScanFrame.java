package io.github.oktylab.portion;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.util.AttributeSet;
import android.view.View;

/** Where to hold the barcode: a bright outline in the middle, everything around it darker. */
public final class ScanFrame extends View {

    private static final int SHADE = Color.argb(153, 0, 0, 0);
    private static final float WIDTH = 0.82f;
    private static final float HEIGHT = 0.46f;
    private static final int CORNER_DP = 18;
    private static final int LINE_DP = 3;

    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path outline = new Path();
    private final Path around = new Path();

    public ScanFrame(Context context, AttributeSet attributes) {
        super(context, attributes);
    }

    /** As parts of the shorter side, so it fits a phone held either way. */
    @Override
    protected void onSizeChanged(int width, int height, int oldWidth, int oldHeight) {
        float side = Math.min(width, height);
        RectF frame = new RectF(0, 0, side * WIDTH, side * HEIGHT);
        frame.offset((width - frame.width()) / 2, (height - frame.height()) / 2);
        float corner = dp(CORNER_DP);
        outline.rewind();
        outline.addRoundRect(frame, corner, corner, Path.Direction.CW);
        // even-odd: what lies inside both shapes stays clear
        around.set(outline);
        around.addRect(0, 0, width, height, Path.Direction.CW);
        around.setFillType(Path.FillType.EVEN_ODD);
    }

    @Override
    protected void onDraw(Canvas canvas) {
        paint.setStyle(Paint.Style.FILL);
        paint.setColor(SHADE);
        canvas.drawPath(around, paint);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(dp(LINE_DP));
        paint.setColor(Color.WHITE);
        canvas.drawPath(outline, paint);
    }

    private float dp(int size) {
        return size * getResources().getDisplayMetrics().density;
    }
}
