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
    private static final String TURN = "{\"compass\":{\"values\":[0.1]}}";
    private static final String SEA = "{\"nmea\":{\"message\":\"$GPGGA,1,2\"}}";
    private static final String OTHER = "{\"nmea\":{\"message\":\"$GPGSV,1,2\"}}";

    @Rule
    public final TemporaryFolder folder = new TemporaryFolder();

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void keepsEveryLineAndGivesThePageOnlyWhatItDrawsWith() throws IOException {
        RecordingFile recording = RecordingFile.open(folder.getRoot(), "a");
        for (String line : new String[] { PLACE, TURN, SEA, OTHER }) recording.add(line);
        RecordingFile.Piece first = recording.read(0);
        assertEquals(PLACE + "\n" + SEA + "\n", first.text);
        assertEquals(recording.length(), first.to);
        recording.add(PLACE);
        assertEquals(PLACE + "\n", recording.read(first.to).text);
        assertEquals(List.of(PLACE, TURN, SEA, OTHER, PLACE), linesOf(recording));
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
    private static List<String> linesOf(RecordingFile recording) throws IOException {
        recording.flush();
        List<String> lines = new ArrayList<>();
        recording.each(lines::add);
        return lines;
    }
}
