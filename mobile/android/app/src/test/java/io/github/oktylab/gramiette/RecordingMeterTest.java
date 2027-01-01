package io.github.oktylab.gramiette;

import static org.junit.Assert.assertEquals;

import org.json.JSONException;
import org.json.JSONObject;
import org.junit.Test;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
public class RecordingMeterTest {
    private static final long STARTED = 1_700_000_000_000L;
    private static final double METRE = 1 / 111_195.0;

    private final RecordingMeter meter = new RecordingMeter(STARTED, WalkRules.RULES);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void countsTheWayOfARecordingWithoutWhatLiesInAPause() throws JSONException {
        clock("start", 0, 50, 1);
        walk(0, 100, 0, 50);
        clock("pause", 100, 150, 1);
        clock("resume", 400, 450, 1);
        walk(400, 500, 400, 50);
        assertEquals(200, meter.metres(), 8);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void countsOnAfterThePhoneWasStartedAgain() throws JSONException {
        clock("start", 0, 5000, 1);
        walk(0, 100, 0, 5000);
        clock("resume", 300, 20, 2);
        walk(300, 400, 100, -280);
        assertEquals(200, meter.metres(), 8);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void aBrokenLineCostsTheWayOnlyItself() throws JSONException {
        clock("start", 0, 50, 1);
        walk(0, 60, 0, 50);
        meter.read("{\"gps\":{\"lat");
        meter.read("{\"gps\":{}}");
        walk(61, 120, 61, 50);
        assertEquals(120, meter.metres(), 6);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void clock(String is, long second, long bootSecond, int boot) throws JSONException {
        meter.read(RecordingLine.of("clock", RecordingLine.clock(is, STARTED + second * 1000, bootSecond * 1_000_000_000, boot)));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void walk(int from, int to, double metres, long bootApart) throws JSONException {
        for (int t = from; t <= to; t++) {
            JSONObject place = new JSONObject()
                .put("elapsedRealtimeNanos", (t + bootApart) * 1_000_000_000)
                .put("latitude", (metres + t - from) * METRE)
                .put("longitude", 0)
                .put("accuracy", 4)
                .put("speed", 1);
            meter.read(RecordingLine.of("gps", place));
        }
    }
}
