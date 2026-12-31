package io.github.oktylab.gramiette;

import java.util.Locale;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RouteLine {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private RouteLine() {}

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static String of(
        long sinceStart,
        double lat,
        double lon,
        Double height,
        Float accuracy,
        Float pressure,
        boolean isAfterBreak,
        Float speed,
        Double heading
    ) {
        return String.format(
            Locale.ROOT,
            "%.1f,%.7f,%.7f,%s,%.1f,%s,%d,%s,%s",
            Math.max(0, sinceStart / 1000.0),
            lat,
            lon,
            height == null ? "" : String.format(Locale.ROOT, "%.1f", height),
            accuracy == null ? 999f : accuracy,
            pressure == null ? "" : String.format(Locale.ROOT, "%.3f", pressure),
            isAfterBreak ? 1 : 0,
            speed == null ? "" : String.format(Locale.ROOT, "%.2f", speed),
            heading == null ? "" : String.format(Locale.ROOT, "%.0f", heading)
        );
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static void measure(String line, RouteMeter meter) {
        String[] fields = line.split(",", -1);
        if (fields.length != 9) return;
        try {
            meter.add(
                Double.parseDouble(fields[0]),
                Double.parseDouble(fields[1]),
                Double.parseDouble(fields[2]),
                Double.parseDouble(fields[4]),
                fields[7].isEmpty() ? Double.NaN : Double.parseDouble(fields[7]),
                fields[6].equals("1")
            );
        } catch (NumberFormatException e) {
        }
    }
}
