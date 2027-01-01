package io.github.oktylab.gramiette;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.zip.GZIPInputStream;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
public class LogFilesTest {
    private static final long TEN = 1_798_711_200_000L;
    private static final long MINUTE = 60_000;
    private static final long EVER = TEN + 100_000 * MINUTE;
    private static final long MUCH = 1_000_000;

    @Rule
    public final TemporaryFolder folder = new TemporaryFolder();

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void everyLineIsInTheFileAtOnceAndGoesOnAfterAStart() throws IOException {
        files(MUCH, MUCH).add(lines(0, 2));
        LogFiles again = files(MUCH, MUCH);
        again.add(lines(2, 3));
        assertEquals(lines(0, 3), copy(again, 0, EVER));
        assertEquals(lines(0, 3), again.tail());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void aFullFileIsPackedAndTheTimesGoOnAcrossAllOfThem() throws IOException {
        LogFiles files = files(100 * line(0).length(), MUCH);
        for (int i = 0; i < 1050; i++) if (files.add(line(i))) pack(files);
        files.add(line(1050));
        assertEquals("11 files of 100 lines at most", 11, names().length);
        assertEquals("only the last is not packed", "log.jsonl", names()[10]);
        assertTrue(names()[9], names()[9].endsWith("10.jsonl.gz"));
        assertEquals(lines(0, 1051), copy(files, 0, EVER));
        assertEquals("inside one packed file", lines(210, 220), copy(files, at(210), at(220)));
        assertEquals("from one into the next ones", lines(150, 420), copy(files, at(150), at(420)));
        assertEquals("from a packed one into the last", lines(990, 1020), copy(files, at(990), at(1020)));
        assertEquals("nothing was logged then", "", copy(files, at(-5), at(0)));
        assertTrue(files.tail().endsWith(lines(900, 1051)));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void aBarSaysWhatWasWrittenWhatIsPackedAndWhatItTakes() throws IOException {
        long size = line(0).length();
        LogFiles files = files(15 * size, MUCH);
        for (int i = 0; i < 26; i++) if (files.add(line(i))) pack(files);
        long packed = new File(logs(), "00000001.jsonl.gz").length();
        assertEquals(Arrays.asList(TEN, at(10), at(20)), Arrays.asList(files.pieces(10 * MINUTE).keySet().toArray()));
        LogPiece first = files.pieces(10 * MINUTE).get(TEN);
        LogPiece second = files.pieces(10 * MINUTE).get(at(10));
        LogPiece third = files.pieces(10 * MINUTE).get(at(20));
        assertEquals("all of it is packed", Arrays.asList(10 * size, 10 * size), Arrays.asList(first.written, first.packed));
        assertEquals("half of it is", Arrays.asList(10 * size, 5 * size), Arrays.asList(second.written, second.packed));
        assertEquals("none of it is", Arrays.asList(6 * size, 0L, 6 * size), Arrays.asList(third.written, third.packed, third.bytes));
        assertEquals("what the files take", packed + 11 * size, first.bytes + second.bytes + third.bytes);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void aTimeIsTakenOutOfPackedAndOpenFilesAndTheLinesGoOn() throws IOException {
        LogFiles files = files(100 * line(0).length(), MUCH);
        for (int i = 0; i < 450; i++) if (files.add(line(i))) pack(files);
        files.remove(at(50), at(310));
        assertEquals("what lay whole inside is gone", 3, names().length);
        assertEquals(lines(0, 50) + lines(310, 450), copy(files, 0, EVER));
        assertEquals(Long.valueOf(50 * line(0).length()), Long.valueOf(files.pieces(100 * MINUTE).firstEntry().getValue().packed));
        files.remove(at(440), at(445));
        files.add(line(450));
        assertEquals(lines(0, 50) + lines(310, 440) + lines(445, 451), copy(files, 0, EVER));
        files.remove(at(2000), at(3000));
        files.remove(at(0) + 1, at(1));
        assertEquals("nothing was logged then", lines(0, 50) + lines(310, 440) + lines(445, 451), copy(files, 0, EVER));
        files.remove(0, EVER);
        assertEquals(0, names().length);
        files.add(line(451));
        assertEquals(line(451), files.tail());
        files.forget();
        assertTrue(files.pieces(MINUTE).isEmpty());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void theOldestPieceGoesWhenThereIsNoMoreRoom() throws IOException {
        long size = line(0).length();
        LogFiles files = files(10 * size, 35 * size);
        for (int i = 0; i < 60; i++) files.add(line(i));
        assertEquals("one piece at a time, not half of all", lines(30, 60), copy(files, 0, EVER));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void nothingIsLostOrTwiceWhenTheAppEndsWhileAFileIsPacked() throws IOException {
        LogFiles files = files(100 * line(0).length(), MUCH);
        files.add(lines(0, 100));
        files.add(line(100));
        LogPacking packing = files.packing();
        assertEquals("before", lines(0, 101), copy(files, 0, EVER));
        assertTrue(packing.make());
        assertEquals("once it is made", lines(0, 101), copy(files, 0, EVER));
        LogFiles again = files(100 * line(0).length(), MUCH);
        again.tidy();
        assertEquals("the half made one is gone", Arrays.asList("00000001.jsonl", "log.jsonl"), Arrays.asList(names()));

        byte[] original = bytesOf(new File(logs(), "00000001.jsonl"));
        pack(again);
        try (FileOutputStream back = new FileOutputStream(new File(logs(), "00000001.jsonl"))) {
            back.write(original);
        }
        LogFiles third = files(100 * line(0).length(), MUCH);
        third.tidy();
        assertEquals("the original that was not deleted yet", lines(0, 101), copy(third, 0, EVER));
        assertNull(third.packing());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void whatIsDeletedWhileItIsPackedStaysDeleted() throws IOException {
        LogFiles files = files(100 * line(0).length(), MUCH);
        files.add(lines(0, 100));
        files.add(line(100));
        LogPacking packing = files.packing();
        assertTrue(packing.make());
        files.remove(at(20), at(30));
        assertTrue(packing.keep());
        assertEquals(lines(0, 20) + lines(30, 101), copy(files, 0, EVER));
        pack(files);
        assertEquals(Arrays.asList("00000001.jsonl.gz", "log.jsonl"), Arrays.asList(names()));
        assertEquals(lines(0, 20) + lines(30, 101), copy(files, 0, EVER));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void theTwoLargeFilesOfTheVersionBeforeAreTakenOver() throws IOException {
        assertTrue(logs().mkdirs());
        LogFiles before = files(MUCH, MUCH);
        before.add(lines(0, 500));
        assertTrue(new File(logs(), "log.jsonl").renameTo(new File(logs(), "before.jsonl")));
        files(MUCH, MUCH).add(lines(500, 800));
        LogFiles files = files(100 * line(0).length(), MUCH);
        files.tidy();
        pack(files);
        if (files.add(line(800))) pack(files);
        assertEquals(Arrays.asList("00000000.jsonl.gz", "00000001.jsonl.gz", "log.jsonl"), Arrays.asList(names()));
        assertEquals(lines(0, 801), copy(files, 0, EVER));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private LogFiles files(long full, long most) {
        return new LogFiles(logs(), full, most);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private File logs() {
        return new File(folder.getRoot(), "logs");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private String[] names() {
        String[] names = logs().list();
        Arrays.sort(names);
        return names;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static void pack(LogFiles files) {
        for (LogPacking next = files.packing(); next != null; next = files.packing()) assertTrue(next.make() && next.keep());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static long at(long minute) {
        return TEN + minute * MINUTE;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static String line(long minute) {
        return LogLine.of(at(minute), "test", String.format("line %04d", minute)) + "\n";
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static String lines(int from, int to) {
        StringBuilder lines = new StringBuilder();
        for (int i = from; i < to; i++) lines.append(line(i));
        return lines.toString();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static String copy(LogFiles files, long from, long to) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        files.copy("head\n", from, to, out);
        String whole = new String(read(new GZIPInputStream(new ByteArrayInputStream(out.toByteArray()))), StandardCharsets.UTF_8);
        assertTrue(whole.startsWith("head\n"));
        return whole.substring("head\n".length());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static byte[] bytesOf(File file) throws IOException {
        try (InputStream in = new FileInputStream(file)) {
            return read(in);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static byte[] read(InputStream in) throws IOException {
        ByteArrayOutputStream all = new ByteArrayOutputStream();
        for (int letter = in.read(); letter >= 0; letter = in.read()) all.write(letter);
        return all.toByteArray();
    }
}
