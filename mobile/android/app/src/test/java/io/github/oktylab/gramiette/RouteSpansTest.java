package io.github.oktylab.gramiette;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
public class RouteSpansTest {
    private static final long TAP = 1_000_000;

    private final RouteSpans spans = new RouteSpans();

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void writesAPlaceAtTheMomentItWasMeasuredHoweverLateItComes() {
        spans.start(50_000, TAP);
        assertEquals(TAP + 20_000, written(70_000).at);
        assertEquals("of the networks, after a newer one of the satellites", TAP + 18_000, written(68_000).at);
        assertEquals("much later than 15 seconds", TAP + 1000, written(51_000).at);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void leavesOutWhatWasMeasuredBeforeTheTapExceptWhereItStarts() {
        spans.start(50_000, TAP);
        assertNull(spans.momentOf(34_000));
        assertEquals(TAP, spans.momentOf(36_000).at);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void leavesOutWhatWasMeasuredInAPauseAndKeepsWhatWasMeasuredBeforeIt() {
        spans.start(50_000, TAP);
        assertTrue(written(51_000).isAfterBreak);
        spans.stop(100_000);
        spans.start(200_000, TAP + 150_000);
        assertNull("measured in the pause", spans.momentOf(150_000));
        RouteSpans.Moment before = written(99_000);
        assertEquals(TAP + 49_000, before.at);
        assertFalse("it belongs to the stretch before the pause", before.isAfterBreak);
        assertTrue(written(203_000).isAfterBreak);
        assertFalse(written(204_000).isAfterBreak);
        assertTrue("the break moves to the one measured first", written(202_000).isAfterBreak);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Test
    public void knowsTheVerySamePlaceGivenTwice() {
        PlacesHeard heard = new PlacesHeard();
        assertTrue(heard.isNew("gps", 5000));
        assertTrue("another provider at the same time", heard.isNew("network", 5000));
        assertFalse(heard.isNew("gps", 5000));
        assertTrue("an older one is another one", heard.isNew("network", 4000));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private RouteSpans.Moment written(long measured) {
        RouteSpans.Moment moment = spans.momentOf(measured);
        spans.wrote(moment);
        return moment;
    }
}
