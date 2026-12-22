// Launch copy (Hinglish), keyed by the i18n keys core uses. Tamil and Telugu catalogues come later.
// Only the home-state questions are written so far; the rest of onboarding copy lands with the state machine.
export const hiEn: Readonly<Record<string, string>> = {
  'onboarding.home_state':
    'Aapka khana kis state ka hai? 🍛\n' +
    'Jahan se ghar ka khana aata hai, woh batao, jis city mein rehte ho woh nahi. Jaise Punjab, UP, Bihar, Tamil Nadu.\n' +
    'Isse pata chalta hai roti zyada banti hai ya chawal. Nahi batana toh "skip" likh do.',
  'onboarding.home_state_retry':
    'Yeh state samajh nahi aaya. State ka naam likho (jaise "Rajasthan" ya "West Bengal"), city ka nahi. Ya "skip".',
  'onboarding.home_state_wheat_check':
    'Ek aakhri sawaal: kya ghar ka khana Punjab, Haryana ya Rajasthan ka hai?\n' +
    'Wahan roti zyada aur chawal hafte mein 2-3 baar hi banta hai, toh plan waisa banayenge.',
  'onboarding.home_state_wheat_check.none': 'Inme se koi nahi',
};
