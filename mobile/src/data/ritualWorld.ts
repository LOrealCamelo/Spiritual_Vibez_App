export const RITUAL_COUNTRIES: string[] = ["Afghanistan","Albania","Algeria","American Samoa","Andorra","Angola","Anguilla","Antarctica","Antigua and Barbuda","Argentina","Armenia","Aruba","Australia","Austria","Azerbaijan","Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bermuda","Bhutan","Bolivia","Bonaire, Sint Eustatius and Saba","Bosnia and Herzegovina","Botswana","Bouvet Island","Brazil","British Indian Ocean Territory","Brunei","Bulgaria","Burkina Faso","Burundi","Cabo Verde","Cambodia","Cameroon","Canada","Cayman Islands","Central African Republic","Chad","Chile","China","Christmas Island","Cocos (Keeling) Islands","Colombia","Comoros","Cook Islands","Costa Rica","Croatia","Cuba","Curaçao","Cyprus","Czechia","Côte d'Ivoire","Democratic Republic of the Congo","Denmark","Djibouti","Dominica","Dominican Republic","Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Falkland Islands (Malvinas)","Faroe Islands","Fiji","Finland","France","French Guiana","French Polynesia","French Southern Territories","Gabon","Gambia","Georgia","Germany","Ghana","Gibraltar","Greece","Greenland","Grenada","Guadeloupe","Guam","Guatemala","Guernsey","Guinea","Guinea-Bissau","Guyana","Haiti","Heard Island and McDonald Islands","Honduras","Hong Kong","Hungary","Iceland","India","Indonesia","Iran","Iraq","Ireland","Isle of Man","Israel","Italy","Jamaica","Japan","Jersey","Jordan","Kazakhstan","Kenya","Kiribati","Kuwait","Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg","Macao","Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Marshall Islands","Martinique","Mauritania","Mauritius","Mayotte","Mexico","Micronesia","Moldova","Monaco","Mongolia","Montenegro","Montserrat","Morocco","Mozambique","Myanmar","Namibia","Nauru","Nepal","Netherlands","New Caledonia","New Zealand","Nicaragua","Niger","Nigeria","Niue","Norfolk Island","North Korea","North Macedonia","Northern Mariana Islands","Norway","Oman","Pakistan","Palau","Palestine","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Pitcairn","Poland","Portugal","Puerto Rico","Qatar","Republic of the Congo","Romania","Russia","Rwanda","Réunion","Saint Barthélemy","Saint Helena, Ascension and Tristan da Cunha","Saint Kitts and Nevis","Saint Lucia","Saint Martin (French part)","Saint Pierre and Miquelon","Saint Vincent and the Grenadines","Samoa","San Marino","Sao Tome and Principe","Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Sint Maarten (Dutch part)","Slovakia","Slovenia","Solomon Islands","Somalia","South Africa","South Georgia and the South Sandwich Islands","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Svalbard and Jan Mayen","Sweden","Switzerland","Syria","Taiwan, Province of China","Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tokelau","Tonga","Trinidad and Tobago","Tunisia","Turkey","Turkmenistan","Turks and Caicos Islands","Tuvalu","Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","United States Minor Outlying Islands","Uruguay","Uzbekistan","Vanuatu","Vatican City","Venezuela","Vietnam","Virgin Islands, British","Virgin Islands, U.S.","Wallis and Futuna","Western Sahara","Yemen","Zambia","Zimbabwe","Åland Islands"].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}));

export const RITUAL_GUIDES: Record<string, {title:string;region:string;summary:string;context:string;source:string}[]> = {
  "India": [
    {
      "title": "Deepavali (Diwali)",
      "region": "Celebrated by diverse communities across India",
      "summary": "A multi-day festival around the new moon in October or November. Families and communities clean and decorate homes, light lamps, share food and gifts, and offer prayers. Meanings and observances vary across religious and regional communities.",
      "context": "A living, diverse tradition; observances are not the same in every Indian household.",
      "source": "https://ich.unesco.org/en/RL/deepavali-02312"
    },
    {
      "title": "Durga Puja in Kolkata",
      "region": "West Bengal",
      "summary": "A ten-day festival honoring the goddess Durga. Community-made clay images, temporary pavilions, music, public art and processions are central to the documented Kolkata tradition.",
      "context": "This entry focuses on Kolkata's specific tradition, not all Durga worship in India.",
      "source": "https://ich.unesco.org/en/RL/durga-puja-in-kolkata-00703"
    }
  ],
  "Indonesia": [
    {
      "title": "Subak water-temple practices",
      "region": "Bali",
      "summary": "Rituals, offerings and artistic performances are connected with the cooperative subak irrigation system. Water-temple networks help farming communities coordinate water and rice cultivation.",
      "context": "A living Balinese cultural landscape maintained by farming communities.",
      "source": "https://ich.unesco.org/en/individual-case-study-00988?id=00013"
    }
  ],
  "Japan": [
    {
      "title": "Oku-noto no Aenokoto",
      "region": "Noto Peninsula, Ishikawa Prefecture",
      "summary": "A rice-farming ritual performed before planting and after harvest. A farmer welcomes the rice-field deity into the home, offers a bath and a meal, and expresses gratitude for the harvest.",
      "context": "A specific agricultural tradition of the Noto Peninsula, not a general description of Japanese religion.",
      "source": "https://ich.unesco.org/en/RL/oku-noto-no-aenokoto-00271"
    }
  ],
  "Mexico": [
    {
      "title": "Indigenous festivity dedicated to the dead (Día de los Muertos)",
      "region": "Indigenous communities in Mexico; forms differ by region",
      "summary": "Families commemorate deceased relatives with home and cemetery offerings, flowers, candles, favorite foods and handmade decorations. The observances connect remembrance, community identity and the agricultural calendar.",
      "context": "UNESCO's description focuses on Indigenous communities. Local traditions should not be reduced to one national stereotype.",
      "source": "https://ich.unesco.org/es/RL/la-fiesta-indigena-dedicada-a-los-muertos-en-mexico-00054"
    }
  ],
  "Morocco": [
    {
      "title": "Gnawa music and lila ceremonies",
      "region": "Gnawa communities",
      "summary": "Gnawa culture includes Sufi brotherhood music, lyrics, festivals and, in some communities, all-night therapeutic ceremonies combining rhythm and trance.",
      "context": "A living tradition shaped by African ancestral practices, Arab-Muslim influences and Amazigh cultural expression; not a generic meditation exercise.",
      "source": "https://ich.unesco.org/en/RL/gnawa-01170"
    }
  ],
  "South Korea": [
    {
      "title": "Jongmyo Jerye and Jongmyo Jeryeak",
      "region": "Jongmyo Shrine, Seoul",
      "summary": "A Confucian royal ancestral rite involving formal offerings, song, dance and traditional music. It is organized by descendants of the Joseon royal family.",
      "context": "A specific royal ancestral rite, not a general practice of every Korean family.",
      "source": "https://ich.unesco.org/en/RL/jongmyo-jerye-and-jongmyo-jeryeak-00016"
    }
  ],
  "Bangladesh": [
    {
      "title": "Mangal Shobhajatra on Pahela Baishakh",
      "region": "Dhaka",
      "summary": "A public procession organized by students and teachers of Dhaka University's Faculty of Fine Art to welcome the Bengali New Year. Handmade masks and floats express hopes for well-being, courage, peace and solidarity.",
      "context": "A modern public cultural festival that began in 1989; not an ancient or universal household ritual.",
      "source": "https://ich.unesco.org/en/RL/mangal-shobhajatra-on-pahela-baishakh-01091"
    }
  ],
  "Ethiopia": [
    {
      "title": "Gada system ceremonies and knowledge",
      "region": "Oromo communities",
      "summary": "The Gada system is an Indigenous Oromo system of governance and social organization. Its knowledge includes rituals, time reckoning, cosmology, oral history and ceremonial practices transmitted across generations.",
      "context": "A living Indigenous system with its own community protocols; this short guide is not a substitute for Oromo voices or teaching.",
      "source": "https://ich.unesco.org/en/RL/gada-system-an-indigenous-democratic-socio-political-system-of-the-oromo-01164"
    }
  ],
  "Peru": [
    {
      "title": "Pilgrimage to the sanctuary of the Lord of Qoyllurit'i",
      "region": "Sinakara Valley, near Cusco",
      "summary": "A major Andean pilgrimage combining Catholic devotion with relationships to pre-Hispanic nature deities. Processions, music and many community dances connect pilgrims from different villages and altitudes.",
      "context": "The pilgrimage is directed by its own Council of Pilgrim Nations and Brotherhood. It is a community-held religious tradition, not a tourist performance to imitate.",
      "source": "https://ich.unesco.org/en/RL/pilgrimage-to-the-sanctuary-of-the-lord-of-qoylluriti-00567"
    }
  ],
  "Spain": [
    {
      "title": "Mystery Play of Elche",
      "region": "Elche, Valencia",
      "summary": "A sacred musical drama performed in the Basilica of Santa Maria and the streets of Elche. The two-act performance depicts the death, Assumption and crowning of the Virgin Mary and includes processions and community volunteers.",
      "context": "A specific living tradition tied to the cultural and linguistic identity of Elche and the Valencian region.",
      "source": "https://ich.unesco.org/en/RL/mystery-play-of-elche-00018"
    }
  ],
  "Thailand": [
    {
      "title": "Songkran, traditional Thai New Year festival",
      "region": "Communities throughout Thailand",
      "summary": "A New Year festival centered on family reunions, respect for elders and ancestors, temple visits and the bathing of Buddha images. Pouring water symbolizes cleansing, reverence and good fortune.",
      "context": "Songkran is practiced by diverse communities across Thailand; observances vary by region and community.",
      "source": "https://ich.unesco.org/en/RL/songkran-in-thailand-traditional-thai-new-year-festival-01719"
    }
  ],
  "Turkey": [
    {
      "title": "Mevlevi Sema ceremony",
      "region": "Konya and other Mevlevi centers",
      "summary": "A Sufi ceremonial tradition involving music, poetry and a structured whirling movement. The ceremony belongs to the Mevlevi order and has a specific spiritual and historical context.",
      "context": "The ceremony is not simply a dance or generic meditation exercise; its meaning belongs to the Mevlevi tradition.",
      "source": "https://ich.unesco.org/en/RL/sema-whirling-ceremony-of-the-mevlevi-order-00100"
    },
    {
      "title": "Semah, Alevi-Bektaşi ritual",
      "region": "Alevi-Bektaşi communities",
      "summary": "A set of rhythmic, symbolic movements performed by women and men side by side, accompanied by devotional music. Semah is part of Cem rituals and is an important way the tradition is transmitted.",
      "context": "Different forms of Semah belong to Alevi-Bektaşi communities and their own ritual settings; they should not be detached from that context.",
      "source": "https://ich.unesco.org/en/RL/semah-alevi-bektasi-ritual-00384"
    }
  ]
};
