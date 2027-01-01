package io.github.oktylab.gramiette;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
public class RecordingFileTest {
    private static final String PLACE = "{\"gps\":{\"latitude\":38.7}}";
    private static final String TURN = turnAt("7100000000");
    private static final String STEP = "{\"stepDetector\":{\"values\":[1]}}";
    private static final String STEPS = "{\"stepCounter\":{\"values\":[52341]}}";
    private static final String SEA = "{\"nmea\":{\"message\":\"$GPGGA,1,2\"}}";
    private static final String OTHER = "{\"nmea\":{\"message\":\"$GPGSV,1,2\"}}";

    @Rule
    public final TemporaryFolder folder = new TemporaryFolder();

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void keepsEveryLineAndGivesThePageAllItDrawsWith() throws IOException {
        RecordingFile recording = RecordingFile.open(folder.getRoot(), "a");
        for (String line : new String[] { PLACE, TURN, STEP, STEPS, SEA, OTHER }) recording.add(line);
        RecordingFile.Piece first = recording.read(0);
        assertEquals(String.join("\n", PLACE, TURN, STEP, STEPS, SEA, ""), first.text);
        assertEquals(recording.length(), first.to);
        recording.add(PLACE);
        assertEquals(PLACE + "\n", recording.read(first.to).text);
        assertEquals(List.of(PLACE, TURN, STEP, STEPS, SEA, OTHER, PLACE), linesOf(recording));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void goesOnInTheSameFileAfterTheAppWasStoppedInTheMiddleOfALine() throws IOException {
        RecordingFile before = RecordingFile.open(folder.getRoot(), "a");
        before.add(PLACE);
        before.close();
        try (FileOutputStream cut = new FileOutputStream(before.file, true)) {
            cut.write("{\"gps\":{\"lat".getBytes(StandardCharsets.UTF_8));
        }
        assertEquals(PLACE + "\n", RecordingFile.known(folder.getRoot(), "a").read(0).text);
        RecordingFile after = RecordingFile.open(folder.getRoot(), "a");
        assertFalse(after.isNew);
        after.add(SEA);
        after.flush();
        assertEquals(List.of(PLACE, SEA), linesOf(after));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void beginsAgainForAnotherActivityAndTakesAwayTheFileOfTheOldApp() throws IOException {
        File old = folder.newFile("route.csv");
        RecordingFile.open(folder.getRoot(), "a").add(PLACE);
        RecordingFile.open(folder.getRoot(), "b");
        assertFalse(old.exists());
        assertNull(RecordingFile.known(folder.getRoot(), "a"));
        assertEquals("", RecordingFile.known(folder.getRoot(), "b").read(0).text);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void givesThePageTheLastTurnOfEachSecondAndEveryStep() throws IOException {
        RecordingFile recording = RecordingFile.open(folder.getRoot(), "a");
        String last = turnAt("7900000000");
        String next = turnAt("8000000000");
        for (String line : new String[] { TURN, STEP, turnAt("7500000000"), STEP, last, next }) recording.add(line);
        assertEquals(String.join("\n", STEP, STEP, last, next, ""), recording.read(0).text);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static String turnAt(String timestamp) {
        return "{\"compass\":{\"values\":[0.1],\"accuracy\":3,\"timestamp\":" + timestamp + "}}";
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static List<String> linesOf(RecordingFile recording) throws IOException {
        recording.flush();
        List<String> lines = new ArrayList<>();
        recording.each(lines::add);
        return lines;
    }
}
