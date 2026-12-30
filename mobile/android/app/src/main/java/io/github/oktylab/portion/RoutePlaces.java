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

final class RoutePlaces implements LocationListener, SensorEventListener, OnNmeaMessageListener {
    interface Taker {
        void take(Location place, long at, Double height, Float pressure, Double heading);
    }

    private static final long EVERY_MS = 1000;
    private static final long AIR_WAIT_MS = 5000;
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

    @SuppressLint("MissingPermission")
    void start() {
        since = SystemClock.elapsedRealtime();
        pressure = 0;
        heading = null;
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
        long at = System.currentTimeMillis() - (now - place.getElapsedRealtimeNanos() / 1_000_000);
        taker.take(place, at, heightOf(place), hasAir ? pressure : null, heading);
    }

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
        }
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        pressure = pressure > 0 ? pressure * 0.8f + event.values[0] * 0.2f : event.values[0];
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}

    @Override
    public void onStatusChanged(String provider, int status, Bundle extras) {}

    @Override
    public void onProviderEnabled(@NonNull String provider) {}

    @Override
    public void onProviderDisabled(@NonNull String provider) {}
}
