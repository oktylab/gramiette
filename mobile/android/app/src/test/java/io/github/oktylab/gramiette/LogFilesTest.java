package io.github.oktylab.gramiette;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
public class LogFilesTest {
    private static final long TEN = 1_798_711_200_000L;
    private static final long MINUTE = 60_000;

    @Rule
    public final TemporaryFolder folder = new TemporaryFolder();

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void everyLineIsInTheFileAtOnceAndGoesOnAfterAStart() throws IOException {
        LogFiles files = files(1_000_000);
        files.add(line(0, "one"));
        files.add(line(1, "two"));
        LogFiles again = files(1_000_000);
        again.add(line(2, "three"));
        assertEquals(line(0, "one") + line(1, "two") + line(2, "three"), copy(again, 0, Long.MAX_VALUE / 10_000));
        assertEquals(line(0, "one") + line(1, "two") + line(2, "three"), again.tail());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void aPartIsCutWhereItsTimesSay() throws IOException {
        LogFiles files = files(1_000_000);
        for (int i = 0; i < 6000; i++) files.add(line(i, "a line of " + i % 7));
        assertEquals(line(4000, "a line of 3") + line(4001, "a line of 4"), copy(files, TEN + 4000 * MINUTE, TEN + 4002 * MINUTE));
        long size = line(0, "a line of 0").length();
        assertEquals(600, files.pieces(10 * MINUTE).size());
        assertEquals(Long.valueOf(10 * size), files.pieces(10 * MINUTE).get(TEN + 50 * MINUTE));
        assertEquals("", copy(files, TEN - 2 * MINUTE, TEN));
        assertTrue(files.tail().endsWith(line(5999, "a line of 0")));
        assertTrue(files.tail().startsWith("{\"at\""));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void aFullFileIsTheOneBeforeAndTheOldestIsLetGo() throws IOException {
        long size = line(0, "1").length();
        LogFiles files = files(3 * size);
        for (int i = 1; i <= 8; i++) files.add(line(i, String.valueOf(i)));
        assertEquals(line(4, "4") + line(5, "5") + line(6, "6") + line(7, "7") + line(8, "8"), copy(files, 0, TEN + 60 * MINUTE));
        files.forget();
        assertTrue(files.pieces(MINUTE).isEmpty());
        files.add(line(9, "9"));
        assertEquals(1, files.pieces(MINUTE).size());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void aTimeIsTakenOutOfBothFilesAndTheLinesGoOn() throws IOException {
        long size = line(0, "1").length();
        LogFiles files = files(3 * size);
        for (int i = 1; i <= 6; i++) files.add(line(i, String.valueOf(i)));
        files.remove(TEN + 2 * MINUTE, TEN + 5 * MINUTE);
        files.add(line(7, "7"));
        assertEquals(line(1, "1") + line(5, "5") + line(6, "6") + line(7, "7"), copy(files, 0, TEN + 60 * MINUTE));
        files.remove(TEN + 20 * MINUTE, TEN + 30 * MINUTE);
        assertEquals(line(5, "5") + line(6, "6") + line(7, "7"), copy(files, TEN + 2 * MINUTE, TEN + 60 * MINUTE));
        files.remove(0, TEN + 60 * MINUTE);
        assertTrue(files.pieces(MINUTE).isEmpty());
        files.add(line(8, "8"));
        assertEquals(line(8, "8"), files.tail());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private LogFiles files(long full) {
        return new LogFiles(new File(folder.getRoot(), "logs"), full);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static String line(long minute, String name) {
        return LogLine.of(TEN + minute * MINUTE, "test", name) + "\n";
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static String copy(LogFiles files, long from, long to) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        files.copy(from, to, out);
        return out.toString("UTF-8");
    }
}
