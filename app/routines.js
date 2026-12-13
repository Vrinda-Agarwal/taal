// ROUTINE LIBRARY - ALL TEXT IS DRAFT FOR VRINDA'S REVIEW (Kathak vocabulary, safety, wording).
// Edit freely. Each cue: { text, seated? }. `seated` is used when the user chose "seated only".
// Phases: grounding (10%), core (60%, cues cycle to fill the time), settle (20%), closing (10%).
// coreCueSeconds = seconds allotted to each core cue.
// Mood tags: anger, grief, anxious, isolation, identity.
// PROTOTYPE: only 2 routines per mood tag. Real use needs 4+ per tag (rotation runs dry otherwise).
// The mood-to-movement mapping is choreographic design logic to pilot-test, not clinical fact.
(function (root) {
  var R = [
    // ---------------- ANGER / INJUSTICE: percussive, controlled release ----------------
    { id: "anger-tatkar", mood_tag: "anger", title: "Tatkar in place", status: "DRAFT", coreCueSeconds: 18,
      grounding: [
        { text: "Stand with feet flat, about hip-width apart. If you prefer, sit. Feel the floor under your feet." },
        { text: "Breathe in through your nose for four counts. Breathe out slowly through your mouth for six." }],
      core: [
        { text: "Tap your right foot softly on the floor, four even beats. Ta, ta, ta, ta.", seated: "Tap your right heel softly on the floor, four even beats. Ta, ta, ta, ta." },
        { text: "Now the left foot. Four even beats, light and steady.", seated: "Now the left heel. Four even beats, light and steady." },
        { text: "Alternate right, left, right, left. Keep it quiet and even. Let each exhale be a soft ha.", seated: "Alternate right, left, right, left with your heels. Let each exhale be a soft ha." },
        { text: "Make the beat a little firmer, but keep your knees soft. Let the floor take the force.", seated: "Make the beat a little firmer with your palms on your thighs. Keep your shoulders loose." },
        { text: "Finish with one gentle stamp on the sam, the first beat. Then stand still for one breath.", seated: "Finish with one gentle pat on your thighs on the sam. Then stay still for one breath." }],
      settle: [
        { text: "Let the feet go quiet. Slow the breath. Feel the echo of the rhythm in your legs." },
        { text: "Soften your jaw and shoulders. Let your hands rest wherever they fall." }],
      closing: "Take one more slow breath. Notice how your body feels now." },

    { id: "anger-chakkar", mood_tag: "anger", title: "Gentle turns", status: "DRAFT", coreCueSeconds: 20,
      grounding: [
        { text: "Find a clear space, or stay seated. Feet flat, spine tall, eyes soft." },
        { text: "Breathe in for four. Out for six. Let your hands hang loose." }],
      core: [
        { text: "Choose one spot ahead of you to look at. This is your anchor.", seated: "Choose one spot ahead of you to look at. This is your anchor." },
        { text: "Turn slowly, a quarter of a circle, on an exhale. Keep your eyes on the anchor as long as you can, then look back to it. Never spin fast.", seated: "Turn your upper body slowly to the right on an exhale. Return to the centre on the inhale." },
        { text: "Return to face the front. Pause. Breathe in.", seated: "Now turn to the left on an exhale. Return to centre." },
        { text: "Turn the other way, a quarter turn, slow and controlled. Stop if you feel dizzy.", seated: "Repeat, slowly, one turn each way. Let your arms sweep in a wide, gentle arc." },
        { text: "Between turns, shake out your hands, like shaking off water. Let the tension leave through your fingertips." }],
      settle: [
        { text: "Stand still. Feel your feet. Let the turning slow into stillness." },
        { text: "Breathe out longer than you breathe in, three times." }],
      closing: "Notice your feet on the floor, and the steadiness you have now." },

    // ---------------- GRIEF / LOW MOOD: slow, flowing, weight-yielding ----------------
    { id: "grief-tribhangi", mood_tag: "grief", title: "Tribhangi sway", status: "DRAFT", coreCueSeconds: 20,
      grounding: [
        { text: "Sit or stand comfortably. Let your weight sink into the floor or the chair." },
        { text: "Breathe in slowly. As you breathe out, let your shoulders fall." }],
      core: [
        { text: "Shift your weight gently onto your right foot, letting your hip soften to the right.", seated: "Lean gently onto your right sit-bone, letting your side body lengthen." },
        { text: "Let your ribs curve the other way, and your head tilt softly. This is the gentle three-bend shape, tribhangi.", seated: "Let your ribs curve the other way, and your head tilt softly, a seated tribhangi." },
        { text: "Slowly float back through the centre, and let the weight yield to the left side.", seated: "Float back through the centre and yield to the left side." },
        { text: "Let your arms follow, slow and heavy, like water, moving only as far as feels kind." },
        { text: "Keep breathing. Nothing to fix. Just let the movement carry the weight." }],
      settle: [
        { text: "Come back to the centre. Rest your hands over your heart or on your lap." },
        { text: "Breathe in for four, out for six. Let the body be held by the floor." }],
      closing: "Take one more slow breath. Whatever you feel is allowed." },

    { id: "grief-waves", mood_tag: "grief", title: "Flowing hands", status: "DRAFT", coreCueSeconds: 20,
      grounding: [
        { text: "Settle into a comfortable seat or a soft-kneed stand. Close your eyes if you like." },
        { text: "Breathe in. Let a long, slow breath out." }],
      core: [
        { text: "Raise your hands slowly, palms facing down, as if resting them on the surface of water." },
        { text: "Move your hands in a slow wave, left and right, with the breath." },
        { text: "Let your wrists lead, soft and rounded, like the slow hand movements of Mohiniyattam." },
        { text: "Draw a slow figure of eight with both hands in front of your body. Keep it small and easy.", seated: "Draw a slow figure of eight with both hands in front of you, resting your elbows if that helps." },
        { text: "Let your hands sink down, heavy, and then rise again on the next inhale." }],
      settle: [
        { text: "Let the hands rest. Feel the weight of your arms." },
        { text: "Breathe slowly. Nothing more to do right now." }],
      closing: "Notice how your body feels. Be kind to it." },

    // ---------------- ANXIOUS / RACING THOUGHTS: breath-locked, repetitive, simple ----------------
    { id: "anxious-arms", mood_tag: "anxious", title: "Breath-locked arms", status: "DRAFT", coreCueSeconds: 16,
      grounding: [
        { text: "Plant your feet. Feel the floor. Look at one still thing in the room." },
        { text: "Breathe in for four, and out for four." }],
      core: [
        { text: "Breathe in, and raise your arms slowly out to the sides, up to shoulder height." },
        { text: "Breathe out, and lower your arms slowly. Same speed as the breath." },
        { text: "Again. Arms rise with the inhale. Arms lower with the exhale." },
        { text: "If thoughts come, let them pass. Come back to the arms, and the breath." },
        { text: "Keep the pattern simple. In, up. Out, down." }],
      settle: [
        { text: "Let your arms rest. Keep the breath long and quiet." },
        { text: "Count your breaths from one to five. Start again at one if you lose count." }],
      closing: "One more slow breath. Notice where your attention is now." },

    { id: "anxious-tintal", mood_tag: "anxious", title: "Counting the beat", status: "DRAFT", coreCueSeconds: 16,
      grounding: [
        { text: "Sit or stand, with one hand resting on your thigh." },
        { text: "Breathe in. Breathe out. Feel the hand on your thigh." }],
      core: [
        { text: "Tap your thigh softly and count aloud or in your head: one, two, three, four." },
        { text: "Repeat the count four times, so there are sixteen beats in all. This is the shape of tintal." },
        { text: "On the ninth beat, turn your palm upward, the empty beat, khali, and keep counting." },
        { text: "Breathe out on beat one of each group of four. Keep the tap soft and even." },
        { text: "If you lose count, begin again at one. There is no wrong beat." }],
      settle: [
        { text: "Let the taps get quieter, and slower, and then stop. Rest your hand." },
        { text: "Breathe in for four, out for six." }],
      closing: "Notice the steadiness of the beat that is still in your body." },

    // ---------------- ISOLATION / SHAME ----------------
    // ADAPTATION: this tag maps to group, mirrored movement (circle format) which a SOLO audio
    // session cannot offer. So these routines are an 'imagine a circle' version: you move alone
    // but are guided to picture a circle of others moving with you. Not the same as real group
    // work. The UI states this. Vrinda to review whether the framing is appropriate.
    { id: "isolation-circle", mood_tag: "isolation", title: "Imagine a circle", adapted: true, status: "DRAFT", coreCueSeconds: 20,
      grounding: [
        { text: "Stand or sit comfortably. Feel your feet or your seat on the ground." },
        { text: "Breathe in. As you breathe out, picture a circle drawn on the floor around you." }],
      core: [
        { text: "Imagine others standing in the circle with you. They are facing in, and have time for you." },
        { text: "Begin a slow step to your right, or sway to your right if seated, as if the circle is moving together.", seated: "Sway slowly to your right, as if the circle is moving together." },
        { text: "Now to the left. Picture the circle moving in the same rhythm as you." },
        { text: "Lift your hands slowly to shoulder height, as if holding the hands of people on either side.", seated: "Lift your hands slowly to shoulder height, as if holding the hands of people on either side." },
        { text: "Bring your hands in to your chest, and out again. You are part of the circle." }],
      settle: [
        { text: "Let the circle slow down with you. Rest your hands on your heart." },
        { text: "Breathe in. Let a slow breath out. You are allowed to take up space." }],
      closing: "Let the circle fade slowly, and keep the feeling of company for a moment." },

    { id: "isolation-pulse", mood_tag: "isolation", title: "A shared pulse", adapted: true, status: "DRAFT", coreCueSeconds: 18,
      grounding: [
        { text: "Sit or stand. Feel the ground hold your weight." },
        { text: "Breathe in. Breathe out. Notice your own pulse, if you can." }],
      core: [
        { text: "Imagine a circle of people, each with a steady pulse, just like yours." },
        { text: "Tap one slow beat on your thigh. Picture the beat passing around the circle." },
        { text: "Tap again, and picture it coming back around to you." },
        { text: "Open both hands, palms up, slowly, as if offering and receiving.", seated: "Open both hands, palms up, slowly, resting them on your lap, as if offering and receiving." },
        { text: "Keep the slow beat going. You are one beat in a larger rhythm." }],
      settle: [
        { text: "Let the beat get slower and softer. Rest your hands." },
        { text: "Breathe in for four, out for six." }],
      closing: "Notice the feeling in your chest and shoulders now." },

    // ---------------- IDENTITY LOSS: expressive, emotion-based (navarasa) ----------------
    { id: "identity-navarasa", mood_tag: "identity", title: "Navarasa, a few at a time", status: "DRAFT", coreCueSeconds: 20,
      grounding: [
        { text: "Sit or stand tall. Soften your face. Let your jaw loosen." },
        { text: "Breathe in. Breathe out. Notice that you are still here." }],
      core: [
        { text: "Shanta, peace. Let your face soften, and let your hands rest open." },
        { text: "Karuna, compassion. Let your brows soften, and bring one hand to your chest." },
        { text: "Veera, courage. Lift your chest gently, and lift your gaze." },
        { text: "Hasya, joy. Let any small smile come. It does not have to be big." },
        { text: "Adbhuta, wonder. Let your eyes widen a little, and your hands open outward." }],
      settle: [
        { text: "Let the face go neutral. Notice which expression felt most like you today." },
        { text: "Breathe in. Breathe out. Let your hands rest." }],
      closing: "Take a breath. Whatever you felt, you are more than any one role." },

    { id: "identity-rasa-choice", mood_tag: "identity", title: "Choose your expression", status: "DRAFT", coreCueSeconds: 20,
      grounding: [
        { text: "Settle your feet or your seat. Roll your shoulders back once, slowly." },
        { text: "Breathe in. Breathe out. Ask yourself quietly, what do I feel right now?" }],
      core: [
        { text: "Pick one expression that matches how you feel today. Show it on your face, softly." },
        { text: "Let your hands show it too. Make a slow shape with your hands that matches the feeling." },
        { text: "Hold the shape for one breath. Then change it a little, as if the feeling can move." },
        { text: "Now choose an expression you would like to feel more of. Let your face and hands move toward it." },
        { text: "Move slowly between the two, with the breath. There is no right way to do this." }],
      settle: [
        { text: "Let both expressions go. Rest your hands and your face." },
        { text: "Breathe slowly. Let the body be plain and still." }],
      closing: "Take one more breath. Notice what feels a little different." }
  ];
  if (typeof module !== "undefined" && module.exports) module.exports = R; else root.TAAL_ROUTINES = R;
})(typeof window !== "undefined" ? window : globalThis);
