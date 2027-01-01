package io.github.oktylab.gramiette;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RouteAxis {
    private static final int PLACE = 0;
    private static final int PACE = 1;
    private static final int DRIFT = 2;

    private final RouteRules rules;
    private final double[] state = new double[3];
    private final double[][] doubt = new double[3][3];

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    RouteAxis(RouteRules rules, double place) {
        this.rules = rules;
        state[PLACE] = place;
        doubt[PLACE][PLACE] = rules.startsWithin * rules.startsWithin;
        doubt[PACE][PACE] = rules.startsAt * rules.startsAt;
        doubt[DRIFT][DRIFT] = 1;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    double place() {
        return state[PLACE];
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    double pace() {
        return state[PACE];
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void goOn(double seconds, double speed) {
        boolean isLost = seconds > rules.lostAfter;
        double stays = Math.exp(-seconds / rules.driftFor);
        double[][] moved = { { 1, isLost ? 0 : seconds, 0 }, { 0, isLost ? 0 : 1, 0 }, { 0, 0, stays } };
        double[] before = state.clone();
        double[][] half = new double[3][3];
        double[][] doubtBefore = new double[3][3];
        for (int i = 0; i < 3; i++) {
            state[i] = 0;
            for (int k = 0; k < 3; k++) {
                state[i] += moved[i][k] * before[k];
                for (int j = 0; j < 3; j++) half[i][j] += moved[i][k] * doubt[k][j];
            }
        }
        for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) for (int k = 0; k < 3; k++) doubtBefore[i][j] += half[i][k] * moved[j][k];
        for (int i = 0; i < 3; i++) doubt[i] = doubtBefore[i];
        double turns = Math.pow(rules.turn + rules.turnPerSpeed * speed * speed, 2);
        doubt[PLACE][PLACE] += isLost ? Math.pow(rules.lostSpeed * seconds, 2) : (turns * Math.pow(seconds, 3)) / 3;
        doubt[PACE][PACE] += isLost ? rules.startsAt * rules.startsAt : turns * seconds;
        if (!isLost) {
            doubt[PLACE][PACE] += (turns * seconds * seconds) / 2;
            doubt[PACE][PLACE] += (turns * seconds * seconds) / 2;
        }
        doubt[DRIFT][DRIFT] += 1 - stays * stays;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void see(double place, double drift, boolean isStanding) {
        tell(new double[] { 1, 0, drift }, place, rules.shake);
        if (isStanding) tell(new double[] { 0, 1, 0 }, 0, rules.stands);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void feel(double pace, double off) {
        tell(new double[] { 0, 1, 0 }, pace, off);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void tell(double[] weights, double value, double metres) {
        double[] gain = new double[3];
        double own = 0;
        double off = value;
        for (int i = 0; i < 3; i++) {
            for (int k = 0; k < 3; k++) gain[i] += doubt[i][k] * weights[k];
            own += weights[i] * gain[i];
            off -= weights[i] * state[i];
        }
        double total = Math.max(own + metres * metres, Math.pow(off / rules.odd, 2));
        for (int i = 0; i < 3; i++) {
            state[i] += (gain[i] * off) / total;
            for (int k = 0; k < 3; k++) doubt[i][k] -= (gain[i] * gain[k]) / total;
        }
    }
}
