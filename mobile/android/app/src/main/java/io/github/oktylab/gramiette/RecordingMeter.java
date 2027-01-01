package io.github.oktylab.gramiette;

import org.json.JSONException;
import org.json.JSONObject;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RecordingMeter {
    private static final double UNKNOWN_ACCURACY = 999;

    private final long startedAt;
    private final RouteOrder order;
    private RouteSpans spans = new RouteSpans();
    private long boot = -1;
    private long bootedAt;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    RecordingMeter(long startedAt, RouteRules rules) {
        this.startedAt = startedAt;
        order = new RouteOrder(rules);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    double metres() {
        return order.metres();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void read(String line) {
        boolean isMeasured = line.startsWith("{\"clock\"") || line.startsWith("{\"gps\"") || line.startsWith("{\"network\"");
        if (!isMeasured) return;
        try {
            JSONObject read = new JSONObject(line);
            String source = read.keys().next();
            take(source, read.getJSONObject(source));
        } catch (JSONException e) {
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void take(String source, JSONObject reading) throws JSONException {
        if (source.equals("clock")) clock(reading);
        else if (source.equals("gps") || source.equals("network")) place(reading, source.equals("network"));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void clock(JSONObject said) throws JSONException {
        long measured = said.getLong("elapsedRealtimeNanos") / 1_000_000;
        if (said.getLong("boot_count") != boot) {
            boot = said.getLong("boot_count");
            bootedAt = said.getLong("currentTimeMillis") - measured;
            spans = new RouteSpans();
        }
        String is = said.getString("is");
        if (!is.equals("finish")) spans.stop(measured);
        if (is.equals("start") || is.equals("resume")) spans.start(measured, bootedAt + measured);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void place(JSONObject at, boolean isOfNetworks) throws JSONException {
        RouteSpans.Moment moment = spans.momentOf(at.getLong("elapsedRealtimeNanos") / 1_000_000);
        if (moment == null) return;
        RouteOrder.Place place = new RouteOrder.Place(
            Math.max(0, moment.at - startedAt) / 1000.0,
            at.getDouble("latitude"),
            at.getDouble("longitude"),
            at.optDouble("accuracy", UNKNOWN_ACCURACY),
            new double[] {
                at.optDouble("speed", Double.NaN),
                at.optDouble("bearing", Double.NaN),
                at.optDouble("bearingAccuracyDegrees", Double.NaN),
            },
            isOfNetworks
        );
        order.add(place, moment.isAfterBreak);
        spans.wrote(moment);
    }
}
