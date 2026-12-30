package io.github.oktylab.portion;

import android.content.Context;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.os.Handler;
import android.os.Looper;

/** Which way the phone points. */
final class Compass implements SensorEventListener {

    interface Taker {
        /** degrees from true north, clockwise */
        void heading(double degrees);
    }

    private static final double LEAST_TURN = 1;

    private final SensorManager sensors;
    private final Taker taker;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final float[] turned = new float[9];
    /** between the magnetic north and the true one, here */
    private float apart;
    private double said = Double.NaN;

    Compass(Context context, Taker taker) {
        this.taker = taker;
        sensors = (SensorManager) context.getSystemService(Context.SENSOR_SERVICE);
    }

    /** `every`: one of the delays of the SensorManager */
    void start(int every) {
        said = Double.NaN;
        Sensor turn = sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (turn != null) sensors.registerListener(this, turn, every, handler);
    }

    void stop() {
        sensors.unregisterListener(this);
    }

    void isAt(Location place) {
        apart = new GeomagneticField((float) place.getLatitude(), (float) place.getLongitude(), (float) place.getAltitude(), System.currentTimeMillis()).getDeclination();
    }

    /**
     * Ahead is where the top of a flat phone points, and where the back of an upright one looks. The two are added, so that
     * nothing jumps while it is lifted.
     */
    @Override
    public void onSensorChanged(SensorEvent event) {
        SensorManager.getRotationMatrixFromVector(turned, event.values);
        double east = turned[1] - turned[2];
        double north = turned[4] - turned[5];
        double degrees = (Math.toDegrees(Math.atan2(east, north)) + apart + 360) % 360;
        double gone = Math.abs((degrees - said + 540) % 360 - 180);
        if (gone < LEAST_TURN) return;
        said = degrees;
        taker.heading(degrees);
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}
}
