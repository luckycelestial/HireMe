const DIFFERENTIATORS = [
  {
    key: 'local',
    titleEn: 'Local-first',
    titleTa: 'உள்ளூர் முன்னுரிமை',
    descEn: 'Opportunities across Tamil Nadu.',
    descTa: 'தமிழ்நாடு முழுவதும் உள்ளூர் வேலை வாய்ப்புகள்.',
  },
  {
    key: 'accessible',
    titleEn: 'Accessible',
    titleTa: 'அனைவருக்கும் எளிமையானது',
    descEn: 'Designed for people with different educational backgrounds and skill levels.',
    descTa: 'பல்வேறு கல்வித் தகுதி மற்றும் திறன் கொண்ட அனைவரும் எளிதில் பயன்படுத்தக்கூடியது.',
  },
  {
    key: 'transparent',
    titleEn: 'Transparent',
    titleTa: 'வெளிப்படையான தகவல்கள்',
    descEn: 'Clear job information and employer details.',
    descTa: 'தெளிவான வேலை விவரங்கள், சம்பளம் மற்றும் நிறுவனத் தகவல்கள்.',
  },
  {
    key: 'direct',
    titleEn: 'Direct connections',
    titleTa: 'நேரடித் தொடர்பு',
    descEn: 'Easier communication between employers and job seekers.',
    descTa: 'நிறுவனங்களுக்கும் வேலை தேடுபவர்களுக்கும் இடையே எளிய நேரடித் தொடர்பு.',
  },
];

const WhyThiranSection = ({ language }) => {
  const isTa = language === 'ta';

  return (
    <section className="border-t border-[#E5DACA] bg-[#FFFDF9] px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Left Header */}
          <div className="lg:col-span-5">
            <p className="text-xs font-bold tracking-[0.14em] text-[#9E1B24] uppercase">
              {isTa ? 'ஏன் Thiran?' : 'Why Thiran?'}
            </p>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#2B140A] sm:text-4xl">
              {isTa
                ? 'உள்ளூர் வாய்ப்புகள். எளிமையான தொடர்பு.'
                : 'Local opportunities. Simpler connections.'}
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#664939] sm:text-base">
              {isTa
                ? 'தமிழ்நாட்டின் உள்ளூர் பணியாளர்களையும் நிறுவனங்களையும் நம்பிக்கையுடனும் தெளிவுடனும் இணைப்பதே எங்கள் நோக்கம்.'
                : 'Built around clarity, trust, and direct communication for Tamil Nadu’s workforce and local businesses.'}
            </p>
          </div>

          {/* Editorial Hairline List */}
          <div className="lg:col-span-7">
            <dl className="divide-y divide-[#E5DACA] border-y border-[#E5DACA]">
              {DIFFERENTIATORS.map((item, idx) => (
                <div
                  key={item.key}
                  className="grid gap-2 py-5 sm:grid-cols-12 sm:items-baseline sm:gap-6"
                >
                  <dt className="flex items-baseline gap-3 sm:col-span-5">
                    <span className="text-xs font-extrabold text-[#9E1B24] tabular-nums">
                      0{idx + 1}
                    </span>
                    <span className="text-base font-extrabold text-[#2B140A]">
                      {isTa ? item.titleTa : item.titleEn}
                    </span>
                  </dt>
                  <dd className="text-sm leading-relaxed text-[#523324] sm:col-span-7">
                    {isTa ? item.descTa : item.descEn}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WhyThiranSection;
