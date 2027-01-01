package io.github.oktylab.gramiette;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import java.util.Collections;
import org.junit.Test;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
public class LogLineTest {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void isOneObjectOfJsonOnOneLine() {
        String line = LogLine.of(1_798_711_200_123L, "sensor", "pressure", "values", new float[] { 1013.25f, Float.NaN }, "on", true, "said", "a \"b\"\n\\c", "none", null);
        assertEquals("{\"at\":\"2026-12-31T10:00:00.123Z\",\"from\":\"android\",\"what\":\"sensor\",\"name\":\"pressure\",\"values\":[1013.25,\"NaN\"],\"on\":true,\"said\":\"a \\\"b\\\"\\n\\\\c\"}", line);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void tellsTheSizeOfWhatIsLongAndTheWholeWayOfAFailure() {
        String line = LogLine.of(0, "broken", "crash", "text", String.join("", Collections.nCopies(500, "x")), "failed", new IllegalStateException("gone"));
        assertTrue(line, line.contains("\"text\":\"(500 letters)\""));
        assertTrue(line, line.contains("IllegalStateException: gone\\nat io.github.oktylab.gramiette.LogLineTest"));
    }
}
