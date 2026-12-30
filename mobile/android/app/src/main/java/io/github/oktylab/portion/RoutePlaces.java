package io.github.oktylab.portion;

import android.annotation.SuppressLint;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.location.OnNmeaMessageListener;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import androidx.annotation.NonNull;
import java.util.Locale;

/**
 * Where the phone is, once a second, from its own satellite receiver, and the pressure of the air and the way the
 * phone points where they can be measured. Nothing is asked of a service of Google's.
 */
final class RoutePlaces implements LocationListener, SensorEventListener, OnNmeaMessageListener {

    interface Taker {
        /** `height` over the sea, `pressure` in hPa and `heading` in degrees are null where the phone does not know them */
        void take(Location place, long at, Double height, Float pressure, Double heading);
    }

    private static final long EVERY_MS = 1000;
    /** Places without a pressure would spoil the heights of all the others, so the first ones wait this long for it. */
    private static final long AIR_WAIT_MS = 5000;
    /** After as many places the receiver will not say any more how far the sea lies from where it counts. */
    private static final int SEA_WAIT = 20;

    private final LocationManager locations;
    private final SensorManager sensors;
    private final Taker taker;
    private final Compass compass;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private long since;
    private float pressure;
    private Double heading;
    private Double seaApart;
    private int waited;

    RoutePlaces(Context context, Taker taker) {
        locations = (LocationManager) context.getSystemService(Context.LOCATION_SERVICE);
        sensors = (SensorManager) context.getSystemService(Context.SENSOR_SERVICE);
        this.taker = taker;
        compass = new Compass(context, degrees -> heading = degrees);
    }

    static boolean isOn(Context context) {
        LocationManager locations = (LocationManager) context.getSystemService(Context.LOCATION_SERVICE);
        return locations.getAllProviders().contains(LocationManager.GPS_PROVIDER)
            && locations.isProviderEnabled(LocationManager.GPS_PROVIDER);
    }

    /** The newest place any receiver of the phone still remembers. Nothing is switched on for it. */
    @SuppressLint("MissingPermission")
    static Location last(Context context) {
        LocationManager locations = (LocationManager) context.getSystemService(Context.LOCATION_SERVICE);
        Location newest = null;
        for (String provider : locations.getProviders(true)) {
            Location known = locations.getLastKnownLocation(provider);
            if (known != null && (newest == null || known.getTime() > newest.getTime())) newest = known;
        }
        return newest;
    }

    /** The permission was asked for before the service started (RecorderPlugin). */
    @SuppressLint("MissingPermission")
    void start() {
        since = SystemClock.elapsedRealtime();
        pressure = 0;
        heading = null;
        // once a second is enough of it, and a slow one takes less of the battery
        compass.start(SensorManager.SENSOR_DELAY_NORMAL);
        Sensor air = sensors.getDefaultSensor(Sensor.TYPE_PRESSURE);
        if (air != null) sensors.registerListener(this, air, SensorManager.SENSOR_DELAY_NORMAL, handler);
        if (!locations.getAllProviders().contains(LocationManager.GPS_PROVIDER)) return;
        locations.addNmeaListener(this, handler);
        locations.requestLocationUpdates(LocationManager.GPS_PROVIDER, EVERY_MS, 0, this, Looper.getMainLooper());
    }

    void stop() {
        locations.removeUpdates(this);
        locations.removeNmeaListener(this);
        sensors.unregisterListener(this);
        compass.stop();
    }

    @Override
    public void onLocationChanged(@NonNull Location place) {
        compass.isAt(place);
        long now = SystemClock.elapsedRealtime();
        boolean hasAir = pressure > 0;
        if (!hasAir && sensors.getDefaultSensor(Sensor.TYPE_PRESSURE) != null && now - since < AIR_WAIT_MS) return;
        // the clock of the satellites and that of the phone can be apart
        long at = System.currentTimeMillis() - (now - place.getElapsedRealtimeNanos() / 1_000_000);
        taker.take(place, at, heightOf(place), hasAir ? pressure : null, heading);
    }

    /**
     * Satellites count the height from a smooth egg, which the sea is up to 100 m away from. The receiver says how
     * far, in its GGA lines. Null until that is known, or known to stay unknown.
     */
    private Double heightOf(Location place) {
        if (!place.hasAltitude()) return null;
        if (seaApart == null && ++waited > SEA_WAIT) seaApart = 0.0;
        return seaApart == null ? null : place.getAltitude() - seaApart;
    }

    @Override
    public void onNmeaMessage(String message, long timestamp) {
        if (seaApart != null || message == null || message.length() < 6) return;
        if (!message.substring(3, 6).toUpperCase(Locale.ROOT).equals("GGA")) return;
        String[] fields = message.split(",");
        if (fields.length < 13 || fields[11].isEmpty() || !fields[12].equals("M")) return;
        try {
            seaApart = Double.parseDouble(fields[11]);
        } catch (NumberFormatException e) {
            // the next one comes in a second
        }
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        // the air trembles more than a phone moves up in a second
        pressure = pressure > 0 ? pressure * 0.8f + event.values[0] * 0.2f : event.values[0];
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}

    // Up to Android 10 the phone calls these three, and a listener without them breaks there.
    @Override
    public void onStatusChanged(String provider, int status, Bundle extras) {}

    @Override
    public void onProviderEnabled(@NonNull String provider) {}

    @Override
    public void onProviderDisabled(@NonNull String provider) {}
}
