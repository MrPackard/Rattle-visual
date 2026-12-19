check_quadratic() {
    local source=quadratic/roots/src/lib.rt proof=quadratic/roots/proofs/Root.antt

    # A fact is named after its condition, so these rename it in the proof too.
    edit $source 'if discriminant < 0.0' 'let least = 0.0; if discriminant < least'
    edit $proof discriminant-lt0 discriminant-least
    proves quadratic 'naming the least discriminant'

    edit $source 'if discriminant < 0.0' 'let least = -1.0; if discriminant < least'
    edit $proof discriminant-lt0 discriminant-least
    fails quadratic 'the square root of a number that may be negative' not_negative

    edit $source '(value.to_bits() >> 52)' 'let _other = value.to_bits(); (value.to_bits() >> 52)'
    proves quadratic "reading a NaN's bits twice"

    edit $source '& 2047' '& 4095'
    fails quadratic "assuming that a NaN's sign is clear" nan_exponent '`4095` (expected)' '`2047` (found)'

    edit quadratic/solve/src/main.rt '(a != 0.0)' '!(a == 0.0)'
    proves quadratic/solve 'another test that a is not 0'

    edit quadratic/solve/src/main.rt ' & (a != 0.0)' ''
    edit quadratic/solve/specs/Lib.antt ' && not (eq a zero)' ''
    fails quadratic/solve 'letting a be 0' 'asks for `IsNonzero a`'

    edit quadratic/solve/src/bytes.rt 'OUTPUT: u32 = 1' 'OUTPUT: u32 = 0x1'
    proves quadratic/solve 'another spelling of its output file'

    edit quadratic/solve/src/bytes.rt 'OUTPUT: u32 = 1' 'OUTPUT: u32 = 2'
    fails quadratic/solve 'writing to another file' is_writing

    edit quadratic/roots/specs/Lib.antt 'four = fin false 1 (pos 2)' 'four = let two = pos 2 in fin false 1 two'
    proves quadratic/solve 'another spelling of 4 in the specs'

    edit quadratic/roots/specs/Lib.antt 'four = fin false 1 (pos 2)' 'four = fin false 1 (pos 1)'
    fails quadratic/solve 'claiming b² - 2ac' not_negative

    # A known limit: with the same contract, a solve that only runs out of memory is proved.
    local solve=$here/quadratic/solve
    edited+=(quadratic/solve/{src/main.rt,proofs/{Bytes,Events,Lib}.antt})
    rm "$solve"/proofs/{Bytes,Events}.antt
    sed -i -n '/^#\[never_panics\]$/,/^{$/p' "$solve/src/main.rt"
    cat >> "$solve/src/main.rt" << 'END'
    let mut all = std::vec::from_elem(0u8, !0);
    all.push(0);
    let _count = all.len();
    0
}
END
    cat > "$solve/proofs/Lib.antt" << 'END'
from RattleGenerated.Prelude use ThisTarget
mod proofs ⦃this_target : ThisTarget⦄ where
from Prim.Native.Nat use ◌+◌, ◌-◌
use Rattle.solve.crate.needs as needs
from RattleLanguage.Target use address_space
from native.List use length, length-append
from std.List use [], ◌∷◌
from std.Path use ap, ◌∙◌, ◌≡◌

pub main {𝓁} : needs.main-needs {𝓁}
main = record {
  returns = λ known.
      let all = known.from_elem-all in
      let count = known.len-_count in
      let full : length all.result ≡ address_space known.target - 1 - 0 = all.ensures.len in
      let more : count.result ≡ length all.result + 1 =
        count.ensures.value ∙ ap length known.push.ensures.value ∙ length-append all.result [ 0 ] in
      let fits = count.range in
      absurd (omega only (full, more, fits));
}
END
    proves quadratic/solve 'running out of memory before it reads anything'

    edit quadratic/src/main.rt 'result ≡ 3' 'result ≡ 1 + 2'
    proves quadratic 'another spelling of its status'

    edit quadratic/src/main.rt 'result ≡ 3' 'result ≡ 4'
    fails quadratic 'claiming another status' main-ensures-as-written TypeMismatch

    edit $source '#[total]' '#[never_panics]'
    fails quadratic "claiming to end, when its callees' contracts don't" 'missing field' root-ends
}
