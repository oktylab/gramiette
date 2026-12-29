package io.github.oktylab.portion;

import android.annotation.SuppressLint;
import android.content.Context;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import androidx.annotation.NonNull;

/**
 * Where the phone is and which way it points, for the dot on an open map. Nothing of it is kept. It also has the
 * receiver running before Start is tapped, so that a route does not begin with places that are far off.
 */
final class Whereabouts implements LocationListener, SensorEventListener {

    interface Taker {
        /** location is switched off on the phone, or on again */
        void off(boolean isOff);

        void place(Location place, boolean isOld);

        /** degrees from true north, clockwise */
        void heading(double degrees);
    }

    private static final long EVERY_MS = 1000;
    /** While the satellites say something, the masts and the wireless networks are not listened to. */
    private static final long SATELLITES_MS = 10_000;
    private static final long OLD_MS = 15_000;
    private static final double LEAST_TURN = 1;

    private final Context context;
    private final LocationManager locations;
    private final SensorManager sensors;
    private final Taker taker;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final float[] turned = new float[9];
    private long satellitesAt;
    /** between the magnetic north and the true one, here */
    private float apart;
    private double said = Double.NaN;

    Whereabouts(Context context, Taker taker) {
        this.context = context;
        this.taker = taker;
        locations = (LocationManager) context.getSystemService(Context.LOCATION_SERVICE);
        sensors = (SensorManager) context.getSystemService(Context.SENSOR_SERVICE);
    }

    /** Only with the permission (RecorderPlugin). */
    @SuppressLint("MissingPermission")
    void start() {
        said = Double.NaN;
        boolean isOn = RoutePlaces.isOn(context);
        taker.off(!isOn);
        Location last = isOn ? RoutePlaces.last(context) : null;
        if (last != null) take(last);
        for (String provider : new String[] { LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER }) {
            if (locations.getAllProviders().contains(provider)) {
                locations.requestLocationUpdates(provider, EVERY_MS, 0, this, Looper.getMainLooper());
            }
        }
        Sensor turn = sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (turn != null) sensors.registerListener(this, turn, SensorManager.SENSOR_DELAY_UI, handler);
    }

    void stop() {
        locations.removeUpdates(this);
        sensors.unregisterListener(this);
    }

    @Override
    public void onLocationChanged(@NonNull Location place) {
        long now = SystemClock.elapsedRealtime();
        if (LocationManager.GPS_PROVIDER.equals(place.getProvider())) satellitesAt = now;
        else if (satellitesAt != 0 && now - satellitesAt < SATELLITES_MS) return;
        take(place);
    }

    private void take(Location place) {
        long age = SystemClock.elapsedRealtime() - place.getElapsedRealtimeNanos() / 1_000_000;
        apart = new GeomagneticField((float) place.getLatitude(), (float) place.getLongitude(), (float) place.getAltitude(), System.currentTimeMillis()).getDeclination();
        taker.place(place, age > OLD_MS);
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

    @Override
    public void onProviderEnabled(@NonNull String provider) {
        taker.off(!RoutePlaces.isOn(context));
    }

    @Override
    public void onProviderDisabled(@NonNull String provider) {
        taker.off(!RoutePlaces.isOn(context));
    }

    // Up to Android 10 the phone calls it, and a listener without it breaks there.
    @Override
    public void onStatusChanged(String provider, int status, Bundle extras) {}
}
