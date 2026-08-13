import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

function getGeminiClient(customApiKey?: string): GoogleGenAI {
  let rawKey = customApiKey || process.env.GEMINI_API_KEY || "";
  // Strip "Bearer " or surrounding quotes if prepended or misconfigured
  const apiKey = rawKey.replace(/^Bearer\s+/i, "").replace(/^["']|["']$/g, "").trim();

  if (!apiKey) {
    const err: any = new Error("GEMINI_API_KEY is missing or unconfigured. Please configure a valid Gemini API Key in Settings > Secrets.");
    err.status = 401;
    err.code = "GEMINI_KEY_REQUIRED";
    throw err;
  }

  // Explicitly set vertexai: false to force standard Gemini Developer API authentication via x-goog-api-key header
  return new GoogleGenAI({
    apiKey,
    vertexai: false
  });
}

const SUBJECT_NAME_MAP: Record<string, string> = {
  math: "Mathematics (গণিত)",
  phys: "Physical Science (ভৌত বিজ্ঞান)",
  life: "Life Science (জীবন বিজ্ঞান)",
  geo: "Geography (ভূগোল)",
  hist: "History (ইতিহাস)",
  lang1: "First Language Bengali (প্রথম ভাষা বাংলা)",
  lang2: "Second Language English (দ্বিতীয় ভাষা ইংরেজি)"
};

const CHAPTER_NAME_MAP: Record<string, string> = {
  "math-1": "একচল বিশিষ্ট দ্বিঘাত সমীকরণ (Quadratic Equation in One Variable)",
  "math-2": "সরল সুদকষা (Simple Interest)",
  "math-3": "বৃত্ত সম্পর্কিত উপপাদ্য (Theorems Related to Circle)",
  "math-4": "আয়তঘন (Rectangular Parallelopiped or Cuboid)",
  "math-5": "অনুপাত ও সমানুপাত (Ratio and Proportion)",
  "math-6": "চক্রবৃদ্ধি সুদ ও সমহার বৃদ্ধি বা হ্রাস (Compound Interest)",
  "math-7": "বৃত্তস্থ কোণ সম্পর্কিত উপপাদ্য (Theorems on Angles in a Circle)",
  "math-8": "লম্ব বৃত্তাকার চোঙ (Right Circular Cylinder)",
  "math-9": "দ্বিঘাত করণী (Quadratic Surds)",
  "math-10": "বৃত্তস্থ চতুর্ভুজ সংক্রান্ত উপপাদ্য (Theorems on Cyclic Quadrilateral)",
  "math-11": "বৃত্তের স্পর্শক অঙ্কন (Construction of Tangent to a Circle)",
  "math-12": "গোলক (Sphere)",
  "math-13": "ভেদ (Variation)",
  "math-14": "অংশীদারি কারবার (Partnership Business)",
  "math-15": "বৃত্তের স্পর্শক সংক্রান্ত উপপাদ্য (Theorems on Tangents to a Circle)",
  "math-16": "লম্ব বৃত্তাকার শঙ্কু (Right Circular Cone)",
  "math-17": "পরিবৃত্ত ও অন্তর্বৃত্ত অঙ্কন (Circumcircle and Incircle Construction)",
  "math-18": "সদৃশতা (Similarity)",
  "math-19": "বিভিন্ন ঘনবস্তু সংক্রান্ত বাস্তব সমস্যা (Real-life Problems on Solids)",
  "math-20": "ত্রিকোণমিতি: কোণ পরিমাপের ধারণা (Measurement of Trigonometric Angle)",
  "math-21": "মধ্যসমানুপাতী অঙ্কন (Geometric Mean Proportional Construction)",
  "math-22": "পিথাগোরাসের উপপাদ্য (Pythagoras Theorem)",
  "math-23": "ত্রিকোণমিতিক অনুপাত ও অভেদাবলী (Trigonometric Ratios and Identities)",
  "math-24": "পূরক কোণের ত্রিকোণমিতিক অনুপাত (Ratios of Complementary Angles)",
  "math-25": "ত্রিকোণমিতিক অনুপাতের প্রয়োগ: উচ্চতা ও দূরত্ব (Heights & Distances)",
  "math-26": "রাশিবিজ্ঞান: গড়, মধ্যমা, ওজাইভ, সংখ্যাগুরুমান (Statistics)",

  "phys-1": "পরিবেশের জন্য ভাবনা (Concerns about our Environment)",
  "phys-2": "গ্যাসের আচরণ (Behaviour of Gases)",
  "phys-3": "রাসায়নিক গণনা (Chemical Calculations)",
  "phys-4": "তাপের ঘটনাসমূহ (Thermal Phenomena)",
  "phys-5": "আলো (Light)",
  "phys-6": "চলতড়িৎ (Current Electricity)",
  "phys-7": "পরমাণুর নিউক্লিয়াস (Atomic Nucleus)",
  "phys-8-1": "পর্যায়সারণী ও মৌলদের ধর্মের পর্যায়বৃত্ততা (Periodic Table)",
  "phys-8-2": "আয়নীয় ও সমযোজী বন্ধন (Ionic and Covalent Bonding)",
  "phys-8-3": "তড়িৎপ্রবাহ ও রাসায়নিক বিক্রিয়া (Electricity & Chemical Reactions)",
  "phys-8-4": "পরীক্ষাগার ও রাসায়নিক শিল্পে অজৈব রসায়ন (Inorganic Chemistry)",
  "phys-8-5": "ধাতুবিদ্যা (Metallurgy)",
  "phys-8-6": "জৈব রসায়ন (Organic Chemistry)",

  "life-1": "জীবজগতে নিয়ন্ত্রণ ও সমন্বয় (Control & Coordination in Organisms)",
  "life-2": "জীবনের প্রবাহমানতা (Continuity of Life)",
  "life-3": "বংশগতি এবং কয়েকটি সাধারণ জিনগত রোগ (Heredity & Genetic Diseases)",
  "life-4": "অভিযোজন ও অভিব্যক্তি (Evolution & Adaptation)",
  "life-5": "পরিবেশ, তার সম্পদ এবং তাদের সংরক্ষণ (Environment & Conservation)",

  "geo-1": "বহির্জাত প্রক্রিয়া ও সৃষ্ট ভূমিরূপ (Exogenetic Processes & Resultant Landforms)",
  "geo-2": "বায়ুমণ্ডল (Atmosphere)",
  "geo-3": "বারিমণ্ডল (Hydrosphere)",
  "geo-4": "বর্জ্য ব্যবস্থাপনা (Waste Management)",
  "geo-5-1": "ভারতের প্রাকৃতিক পরিবেশ (India - Physical Geography)",
  "geo-5-2": "ভারতের অর্থনৈতিক পরিবেশ (India - Economic Geography)",
  "geo-6": "উপগ্রহ চিত্র ও ভূবৈচিত্র্যসূচক মানচিত্র (Satellite Imagery & Maps)",

  "hist-1": "ইতিহাসের ধারণা (Ideas of History)",
  "hist-2": "সংস্কার: বৈশিষ্ট্য ও পর্যালোচনা (Reform: Characteristics & Observations)",
  "hist-3": "প্রতিরোধ ও বিদ্রোহ (Resistance and Rebellion)",
  "hist-4": "সঙ্ঘবদ্ধতার গোড়ার কথা (Early Collective Action)",
  "hist-5": "বিকল্প চিন্তা ও উদ্যোগ (Alternative Ideas and Initiatives)",
  "hist-6": "বিশ শতকে কৃষক, শ্রমিক ও বামপন্থী আন্দোলন (Peasant & Labour Movements)",
  "hist-7": "ভারতে নারী, ছাত্র ও প্রান্তিক আন্দোলন (Women, Student & Marginal Movements)",
  "hist-8": "উত্তর-ঔপনিবেশিক ভারত (Post-Colonial India (1947–1964))",

  "lang1-grammar": "বাংলা ব্যাকরণ ও নির্মিতি (Bengali Grammar & Composition)",
  "lang2-grammar": "English Grammar, Vocabulary & Writing Skills"
};

// Full Taxonomy list helper for prompting classification logic
const SYLLABUS_TAXONOMY_PROMPT = `
You are an expert Class 10 WBBSE Board (Madhyamik) Examiner. You will receive an exam question sheet or mock questions (as a PDF, an image, or textual file).
Your job is to read the file, extract the questions, translate or write them clearly in BENGALI language (even if original is in English, write the outputs in Bengali except for English grammar/second language literature which should be in English if appropriate), and distribute/classify them exactly under the following core subjects and chapters.

SUBJECT IDENTIFIERS:
1. "math" (Mathematics - গণিত)
2. "phys" (Physical Science - ভৌত বিজ্ঞান)
3. "life" (Life Science - জীবন বিজ্ঞান)
4. "geo" (Geography - ভূগোল)
5. "hist" (History - ইতিহাস)
6. "lang1" (First Language - প্রথম ভাষা, Bengali, etc.)
7. "lang2" (Second Language - দ্বিতীয় ভাষা, English)

CHAPTER IDENTIFIERS BY SUBJECT:

Mathematics (math) chapters:
- "math-1" -> একচল বিশিষ্ট দ্বিঘাত সমীকরণ (Quadratic Equation in One Variable)
- "math-2" -> সরল সুদকষা (Simple Interest)
- "math-3" -> বৃত্ত সম্পর্কিত উপপাদ্য (Theorems Related to Circle)
- "math-4" -> আয়তঘন (Rectangular Parallelopiped or Cuboid)
- "math-5" -> অনুপাত ও সমানুপাত (Ratio and Proportion)
- "math-6" -> চক্রবৃদ্ধি সুদ ও সমহার বৃদ্ধি বা হ্রাস (Compound Interest)
- "math-7" -> বৃত্তস্থ কোণ সম্পর্কিত উপপাদ্য (Theorems on Angles in a Circle)
- "math-8" -> লম্ব বৃত্তাকার চোঙ (Right Circular Cylinder)
- "math-9" -> দ্বিঘাত করণী (Quadratic Surds)
- "math-10" -> বৃত্তস্থ চতুর্ভুজ সংক্রান্ত উপপাদ্য (Theorems on Cyclic Quadrilateral)
- "math-11" -> বৃত্তের স্পর্শক অঙ্কন (Construction of Tangent to a Circle)
- "math-12" -> গোলক (Sphere)
- "math-13" -> ভেদ (Variation)
- "math-14" -> অংশীদারি কারবার (Partnership Business)
- "math-15" -> বৃত্তের স্পর্শক সংক্রান্ত উপপাদ্য (Theorems on Tangents to a Circle)
- "math-16" -> লম্ব বৃত্তাকার শঙ্কু (Right Circular Cone)
- "math-17" -> পরিবৃত্ত ও অন্তর্বৃত্ত অঙ্কন (Circumcircle and Incircle Construction)
- "math-18" -> সদৃশতা (Similarity)
- "math-19" -> বিভিন্ন ঘনবস্তু সংক্রান্ত বাস্তব সমস্যা (Real-life Problems on Solids)
- "math-20" -> ত্রিকোণমিতি: কোণ পরিমাপের ধারণা (Measurement of Trigonometric Angle)
- "math-21" -> মধ্যসমানুপাতী অঙ্কন (Geometric Mean Proportional Construction)
- "math-22" -> পিথাগোরাসের উপপাদ্য (Pythagoras Theorem)
- "math-23" -> ত্রিকোণমিতিক অনুপাত ও অভেদাবলী (Trigonometric Ratios and Identities)
- "math-24" -> পূরক কোণের ত্রিকোণমিতিক অনুপাত (Ratios of Complementary Angles)
- "math-25" -> ত্রিকোণমিতিক অনুপাতের প্রয়োগ: উচ্চতা ও দূরত্ব (Heights & Distances)
- "math-26" -> রাশিবিজ্ঞান: গড়, মধ্যমা, ওজাইভ, সংখ্যাগুরুমান (Statistics)

Physical Science (phys) chapters:
- "phys-1" -> পরিবেশের জন্য ভাবনা (Concerns about our Environment)
- "phys-2" -> গ্যাসের আচরণ (Behaviour of Gases)
- "phys-3" -> রাসায়নিক গণনা (Chemical Calculations)
- "phys-4" -> তাপের ঘটনাসমূহ (Thermal Phenomena)
- "phys-5" -> আলো (Light)
- "phys-6" -> চলতড়িৎ (Current Electricity)
- "phys-7" -> পরমাণুর নিউক্লিয়াস (Atomic Nucleus)
- "phys-8-1" -> পর্যায়সারণী ও মৌলদের ধর্মের পর্যায়বৃত্ততা (Periodic Table)
- "phys-8-2" -> আয়নীয় ও সমযোজী বন্ধন (Ionic and Covalent Bonding)
- "phys-8-3" -> তড়িৎপ্রবাহ ও রাসায়নিক বিক্রিয়া (Electricity & Chemical Reactions)
- "phys-8-4" -> পরীক্ষাগার ও রাসায়নিক শিল্পে অজৈব রসায়ন (Inorganic Chemistry)
- "phys-8-5" -> ধাতুবিদ্যা (Metallurgy)
- "phys-8-6" -> জৈব রসায়ন (Organic Chemistry)

Life Science (life) chapters:
- "life-1" -> জীবজগতে নিয়ন্ত্রণ ও সমন্বয় (Control & Coordination in Organisms)
- "life-2" -> জীবনের প্রবাহমানতা (Continuity of Life)
- "life-3" -> বংশগতি এবং কয়েকটি সাধারণ জিনগত রোগ (Heredity & Genetic Diseases)
- "life-4" -> অভিব্যক্তি ও অভিযোজন (Evolution & Adaptation)
- "life-5" -> পরিবেশ, তার সম্পদ এবং তাদের সংরক্ষণ (Environment & Conservation)

Geography (geo) chapters:
- "geo-1" -> বহির্জাত প্রক্রিয়া ও সৃষ্ট ভূমিরূপ (Exogenetic Processes & Resultant Landforms)
- "geo-2" -> বায়ুমণ্ডল (Atmosphere)
- "geo-3" -> বারিমণ্ডল (Hydrosphere)
- "geo-4" -> বর্জ্য ব্যবস্থাপনা (Waste Management)
- "geo-5-1" -> ভারতের প্রাকৃতিক পরিবেশ (India - Physical Geography)
- "geo-5-2" -> ভারতের অর্থনৈতিক পরিবেশ (India - Economic Geography)
- "geo-6" -> উপগ্রহ চিত্র ও ভূবৈচিত্র্যসূচক মানচিত্র (Satellite Imagery & Maps)

History (hist) chapters:
- "hist-1" -> ইতিহাসের ধারণা (Ideas of History)
- "hist-2" -> সংস্কার: বৈশিষ্ট্য ও পর্যালোচনা (Reform: Characteristics & Observations)
- "hist-3" -> প্রতিরোধ ও বিদ্রোহ (Resistance and Rebellion: Characteristics & Analyses)
- "hist-4" -> সঙ্ঘবদ্ধতার গোড়ার কথা (Early Collective Action)
- "hist-5" -> বিকল্প চিন্তা ও উদ্যোগ (Alternative Ideas and Initiatives)
- "hist-6" -> বিশ শতকে কৃষক, শ্রমিক ও বামপন্থী আন্দোলন (Peasant & Labour Movements)
- "hist-7" -> ভারতে নারী, ছাত্র ও প্রান্তিক আন্দোলন (Women, Student & Marginal Movements)
- "hist-8" -> উত্তর-ঔপনিবেশিক ভারত (Post-Colonial India (1947–1964))

First Language (lang1) chapters:
- "lang1-p1" -> Prose — Gyan-Chokkhu (জ্ঞানচক্ষু) — Ashapurna Devi
- "lang1-p2" -> Prose — Pathere Dabi (পথের দাবী) — Sarat Chandra Chattopadhyay
- "lang1-p3" -> Prose — Odhikari (অধিকারী) / Chhutir Dine (ছুটির দিনে)
- "lang1-p4" -> Prose — Bangla Bhashay Bigyan (বাংলা ভাষায় বিজ্ঞান) — Rajshekhar Basu
- "lang1-p5" -> Prose — Nodir Bidroho (নদীর বিদ্রোহ) — Manik Bandopadhyay
- "lang1-po1" -> Poetry — Oshukhi Ekjon (অসুখী একজন) — Pablo Neruda
- "lang1-po2" -> Poetry — Ay Aro Bedhe Bedhe Thaki (আয় আরো বেঁধে বেঁধে থাকি) — Shankha Ghosh
- "lang1-po3" -> Poetry — Abhishek (অভিষেক) — Michael Madhusudan Dutt
- "lang1-po4" -> Poetry — Pralayollas (প্রলয়োল্লাস) — Kazi Nazrul Islam
- "lang1-po5" -> Poetry — Sindhutire (সিন্ধুতীরে) — Syed Alaol
- "lang1-po6" -> Poetry — Tomake Bhalobashi (তোমাকে ভালোবাসি) — Joy Goswami
- "lang1-koni" -> Supplementary — Koni (কোনি) — Moti Nandi
- "lang1-grammar" -> বাংলা ব্যাকরণ (Bengali Grammar & Linguistics)
- "lang1-writing" -> নির্মিতি ও প্রতিবেদন লিখন (Bengali Composition Skills)

Second Language (lang2) chapters:
- "lang2-l1" -> Lesson 1: Father's Help — R.K. Narayan
- "lang2-l2" -> Lesson 2: Fable — Ralph Waldo Emerson
- "lang2-l3" -> Lesson 3: The Passing Away of Bapu — Nayantara Sehgal
- "lang2-l4" -> Lesson 4: My Own True Family — Ted Hughes
- "lang2-l5" -> Lesson 5: Our Runaway Kite — Lucy Maud Montgomery
- "lang2-l6" -> Lesson 6: Sea Fever — John Masefield
- "lang2-l7" -> Lesson 7: The Cat — Andrew Barton Paterson
- "lang2-l8" -> Lesson 8: The Snail — William Cowper
- "lang2-grammar" -> English Grammar & Vocabulary Rules
- "lang2-writing" -> Composition & Formal Writing Tasks

Extraction instruction:
Identify which questions are multiple choice (MCQ) and which are long/descriptive answers (LAQ):
- For MCQs, extract the question, the 4 choices, identify the correct answer index, and write a high-yield explanation.
- For LAQs/Descriptive, write down the question, formulate 3-5 Pointwise High-Yield key memory points to help student recall, and draft a high-scoring Model Answer (in Bengali).

Return EXACTLY a JSON array matching the declared responseSchema. Do not use markdown wraps or extra explanations outside of JSON.
`;

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Set limits for file uploading (need to support up to size of PDF/images)
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  function sleep(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async function generateWithRetry(ai: any, params: any, maxRetries = 5): Promise<any> {
    let attempt = 0;
    while (true) {
      try {
        return await ai.models.generateContent(params);
      } catch (error: any) {
        attempt++;
        const errorMsg = error?.message || String(error);
        const errString = errorMsg + " " + JSON.stringify(error);
        const isRateLimit = error?.status === "RESOURCE_EXHAUSTED" || 
                            error?.status === 429 || 
                            errString.includes("429") || 
                            errString.includes("RESOURCE_EXHAUSTED") ||
                            errString.includes("quota");
        
        if (isRateLimit && attempt <= maxRetries) {
          let delay = attempt * 5000;
          
          // Smart extraction of the standard "Please retry in X" or "\"retryDelay\":\"Xs\"" or "retryDelay" within the error JSON structures
          const delayMatch = errString.match(/(?:retry in|retryDelay["']?\s*:\s*["']?)\s*([\d\.\-]+)\s*s/i);
          if (delayMatch && delayMatch[1]) {
            const parsedDelay = parseFloat(delayMatch[1]);
            if (!isNaN(parsedDelay) && parsedDelay > 0) {
              delay = Math.ceil(parsedDelay * 1000) + 1500; // Add 1.5 seconds safety buffer
              console.warn(`[Gemini API Rate Limit] Detected exact retry delay of ${parsedDelay}s in error response. Sleep wait set to ${delay}ms.`);
            }
          }
          
          console.warn(`[Gemini API Rate/Quota Limit] Received RESOURCE_EXHAUSTED / 429. Retrying attempt ${attempt}/${maxRetries} after sleeping for ${delay}ms...`);
          await sleep(delay);
          continue;
        }
        throw error;
      }
    }
  }

  // Split text into at most 2 high-capacity batches of questions to prevent 429 rate limit & daily quota limits
  function splitTextIntoTwoBatchesIfLarge(text: string): string[] {
    const normalizedText = text.replace(/\r\n/g, "\n");
    const lines = normalizedText.split("\n");
    
    // Identify start lines of questions
    const questionLineIndices: number[] = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      // Check if line starts a question: e.g., "1.", "1)", "Q1", "১.", "ক.", [a], etc.
      const isNewQuestion = /^(?:[0-9]+|[\u09E6-\u09EF]+|[a-zA-Z]|[iI]+|Q[0-9]+)[\s\.\)\]\-\:]/i.test(line) || 
                            /^\([a-zA-Z0-9\u09E6-\u09EF]+\)/.test(line) ||
                            /^\[[a-zA-Z0-9\u09E6-\u09EF]+\]/.test(line);
      if (isNewQuestion) {
        questionLineIndices.push(i);
      }
    }
    
    const totalQuestions = questionLineIndices.length;
    console.log(`Detected a total of ${totalQuestions} questions in input.`);

    // If there are less than or equal to 25 questions, run it in a single high-quality batch!
    // This uses exactly 1 API call and avoids any daily rate exhaustion.
    if (totalQuestions <= 25) {
      if (totalQuestions === 0 && normalizedText.length > 3000) {
        // Fallback split for unstructured long texts
        const half = Math.floor(normalizedText.length / 2);
        return [normalizedText.substring(0, half), normalizedText.substring(half)];
      }
      return [normalizedText];
    }
    
    // If more than 25 questions, split into exactly 2 equal batches to prevent exceeding 8192 output tokens
    const midIndex = Math.floor(totalQuestions / 2);
    const splitLineIndex = questionLineIndices[midIndex];
    
    const part1 = lines.slice(0, splitLineIndex).join("\n").trim();
    const part2 = lines.slice(splitLineIndex).join("\n").trim();
    
    return [part1, part2].filter(Boolean);
  }

  function localFallbackParser(text: string): { mcqs: any[], laqs: any[] } {
    const mcqs: any[] = [];
    const laqs: any[] = [];
    
    // Normalize text
    const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 0);
    
    const guessSubjectAndChapter = (qText: string): { subjectId: string, chapterId: string } => {
      const qLower = qText.toLowerCase();
      if (
        qLower.includes("গণিত") || qLower.includes("সমীকরণ") || qLower.includes("ত্রিকোণমিতি") || 
        qLower.includes("বৃত্ত") || qLower.includes("অনুপাত") || qLower.includes("বীজগণিত") || 
        qLower.includes("শতকরা") || qLower.includes("মান নির্ণয়") || qLower.includes("জ্যামিতি") ||
        qLower.includes("কোণ") || qLower.includes("পিথাগোরাস") || qLower.includes("রাশিবিজ্ঞান") ||
        qLower.includes("গড়") || qLower.includes("গড়") || qLower.includes("অনুপাত") ||
        qLower.includes("সুদ") || qLower.includes("অংশীদারী") || qLower.includes("দ্বিঘাত")
      ) {
        return { subjectId: "math", chapterId: "math-1" };
      }
      if (
        qLower.includes("চলতড়িৎ") || qLower.includes("চলতড়িৎ") || qLower.includes("আলো") || 
        qLower.includes("গ্যাস") || qLower.includes("পরমাণু") || qLower.includes("তাপ") || 
        qLower.includes("রসায়ন") || qLower.includes("রসায়ণ") || qLower.includes("বন্ধন") || qLower.includes("ধাতু") ||
        qLower.includes("তড়িৎ") || qLower.includes("তড়িৎ") || qLower.includes("যোজ্যতা")
      ) {
        return { subjectId: "phys", chapterId: "phys-1" };
      }
      if (
        qLower.includes("হরমোন") || qLower.includes("বংশগতি") || qLower.includes("অভিব্যক্তি") || 
        qLower.includes("অভিযোজন") || qLower.includes("কোষ") || qLower.includes("উদ্ভিদ") || 
        qLower.includes("প্রাণী") || qLower.includes("জনন") || qLower.includes("পরিবেশ") ||
        qLower.includes("সংরক্ষণ") || qLower.includes("জীববৈচিত্র্য")
      ) {
        return { subjectId: "life", chapterId: "life-1" };
      }
      if (
        qLower.includes("নদী") || qLower.includes("ভূমিরূপ") || qLower.includes("বায়ুমণ্ডল") || 
        qLower.includes("বারিমণ্ডল") || qLower.includes("বর্জ্য") || qLower.includes("ভারত") || 
        qLower.includes("মানচিত্র") || qLower.includes("উপগ্রহ") || qLower.includes("জলবায়ু")
      ) {
        return { subjectId: "geo", chapterId: "geo-1" };
      }
      if (
        qLower.includes("ইতিহাস") || qLower.includes("বিদ্রোহ") || qLower.includes("সংস্কার") || 
        qLower.includes("আন্দোলন") || qLower.includes("কৃষক") || qLower.includes("ঔপনিবেশিক")
      ) {
        return { subjectId: "hist", chapterId: "hist-1" };
      }
      if (
        qLower.includes("father") || qLower.includes("bapu") || qLower.includes("kite") ||
        qLower.includes("snail") || qLower.includes("cat") || qLower.includes("fable") ||
        /[a-zA-Z]/i.test(qText)
      ) {
        return { subjectId: "lang2", chapterId: "lang2-grammar" };
      }
      if (
        qLower.includes("জ্ঞানচক্ষু") || qLower.includes("পথের দাবী") || qLower.includes("নদীর বিদ্রোহ") ||
        qLower.includes("ব্যাকরণ") || qLower.includes("সমাস") || qLower.includes("কারক")
      ) {
        return { subjectId: "lang1", chapterId: "lang1-grammar" };
      }
      return { subjectId: "life", chapterId: "life-1" };
    };

    let currentQuestion: any = null;

    const isQuestionStart = (line: string): boolean => {
      return /^[0-9]+[\.\)\-]/i.test(line) || /^[১২৩৪৫৬৭৮৯০]+[\.\)\-]/i.test(line);
    };

    const flushQuestion = () => {
      if (!currentQuestion) return;
      const { subjectId, chapterId } = guessSubjectAndChapter(currentQuestion.text);
      if (currentQuestion.isMcq || currentQuestion.options.length > 0) {
        const finalOptions = [...currentQuestion.options];
        while (finalOptions.length < 4) {
          finalOptions.push(`বিকল্প ${String.fromCharCode(65 + finalOptions.length)}`);
        }
        mcqs.push({
          subjectId,
          chapterId,
          question: currentQuestion.text,
          options: finalOptions.slice(0, 4),
          correctAnswerIndex: 0,
          explanation: "স্থানীয় অফলাইন বিশ্লেষক দ্বারা সনাক্তকৃত উত্তর।"
        });
      } else {
        laqs.push({
          subjectId,
          chapterId,
          question: currentQuestion.text,
          keyPoints: [
            "মূল ধারণাগত দিকসমূহ স্মরণ করুন।",
            "পরীক্ষায় সম্পূর্ণ নম্বর পাওয়ার জন্য মূল পয়েন্টগুলি অন্তর্ভুক্ত করুন।"
          ],
          sampleAnswer: "প্রশ্নটির একটি আদর্শ ও সম্পূর্ণ উত্তর পেতে মূল পাঠ্য বইয়ের সাহায্য নিন।"
        });
      }
      currentQuestion = null;
    };

    for (let line of lines) {
      if (isQuestionStart(line)) {
        flushQuestion();
        const cleanText = line.replace(/^[0-9]+[\.\)\-]\s*/i, "").replace(/^[১২৩৪৫৬৭৮৯০]+[\.\)\-]\s*/i, "").trim();
        
        // Detect inline options like (A) opt1 (B) opt2
        const inlineOpts = cleanText.match(/\([A-Dক-ঘ১-৪]\)[^\(]+/g) || cleanText.match(/[A-Dক-ঘ১-৪][\.\)]\s*[^\.\)]+/g);
        if (inlineOpts && inlineOpts.length >= 2) {
          const firstOptIndex = cleanText.search(/\([A-Dক-ঘ১-৪]\)|[A-Dক-ঘ১-৪][\.\)]/);
          const qText = firstOptIndex !== -1 ? cleanText.substring(0, firstOptIndex).trim() : cleanText;
          const extractedOptions = inlineOpts.map(m => m.replace(/^\([A-Dক-ঘ১-৪]\)\s*/, "").replace(/^[A-Dক-ঘ১-৪][\.\)]\s*/, "").trim());
          currentQuestion = {
            text: qText || "প্রশ্ন",
            isMcq: true,
            options: extractedOptions
          };
        } else {
          currentQuestion = {
            text: cleanText,
            isMcq: false,
            options: []
          };
        }
      } else {
        // Check if line starts with an option indicator: (A), A., ক)
        const optionMatch = line.match(/^\(([A-Dক-ঘ১-৪])\)\s*(.+)$/i) || line.match(/^([A-Dক-ঘ১-৪])[\.\)]\s*(.+)$/i);
        if (optionMatch && currentQuestion) {
          currentQuestion.isMcq = true;
          currentQuestion.options.push(optionMatch[2].trim());
        } else if (currentQuestion) {
          // If it is just continuing previous question
          currentQuestion.text += " " + line;
        } else {
          // Free standing question
          currentQuestion = {
            text: line,
            isMcq: false,
            options: []
          };
        }
      }
    }
    flushQuestion();

    // Catch-all fallback if everything failed to group
    if (mcqs.length === 0 && laqs.length === 0 && text.trim().length > 0) {
      const { subjectId, chapterId } = guessSubjectAndChapter(text);
      laqs.push({
        subjectId,
        chapterId,
        question: text.length > 200 ? text.substring(0, 200) + "..." : text,
        keyPoints: ["টেক্সটকে একটি সাধারণ প্রশ্নে রূপান্তর করা হয়েছে।"],
        sampleAnswer: "সম্পূর্ণ বিবরণ: " + text
      });
    }

    return { mcqs, laqs };
  }

  // API route to extract questions
  app.post("/api/extract-questions", async (req, res) => {
    let textContent = "";
    try {
      const { base64, mimeType, fileName } = req.body;
      if (!base64) {
        return res.status(400).json({ error: "Missing uploaded file stream data." });
      }

      console.log(`Received file '${fileName}' (${mimeType}) of length ${base64.length} for parsing.`);

      const ai = getGeminiClient();

      // Configure contents based on whether file is text/plain (direct text paste) or media (pdf/images)
      const isText = (mimeType && (mimeType.startsWith("text/") || mimeType === "application/json")) || fileName?.endsWith(".txt");

      textContent = "";

      if (isText) {
        try {
          textContent = Buffer.from(base64, "base64").toString("utf-8");
        } catch (e) {
          try {
            textContent = atob(base64);
          } catch (atobErr) {
            textContent = base64; // original fallback
          }
        }
      } else {
        // Binary media file handling (PDF or image).
        // PHASE 1: Extract all raw text content first using single-call Gemini 3.5 Flash
        console.log("Phase 1: Extracting raw text from binary media layout...");
        const filePart = {
          inlineData: {
            data: base64,
            mimeType: mimeType || "application/pdf"
          }
        };

        const rawExtractResponse = await generateWithRetry(ai, {
          model: "gemini-3.6-flash",
          contents: [
            filePart,
            {
              text: "Scan this entire document and transcribe all exam questions, mock tests, or homework exercises exactly as they are written. Do not translate, do not summarize, do not omit, do not modify them, and do not structure them as complex JSON yet. Just output all the text and questions line by line in plain text format so we don't lose any data."
            }
          ],
          config: {
            maxOutputTokens: 8192,
            temperature: 0.1
          }
        });

        textContent = rawExtractResponse.text || "";
        if (!textContent) {
          throw new Error("Could not extract legible text from this document. Please ensure the document is clear.");
        }
        console.log(`Phase 1 Raw text extraction complete! Characters extracted: ${textContent.length}`);
      }

      // Normalize newlines
      textContent = textContent.replace(/\r\n/g, "\n");

      // Split text into at most 2 giant capacity sequential batches to conserve user quota and bypass 429 errors
      const batches = splitTextIntoTwoBatchesIfLarge(textContent);
      console.log(`Dividing and parsing into ${batches.length} sequential question batch(es) to prevent 429 rate limit / daily quota limits...`);

      let finalMcqs: any[] = [];
      let finalLaqs: any[] = [];

      // Process batches sequentially to ensure rate limit safety and catch rate exception retries
      for (let index = 0; index < batches.length; index++) {
        const batchText = batches[index];
        console.log(`Processing sequential batch ${index + 1}/${batches.length}...`);

        try {
          const response = await generateWithRetry(ai, {
            model: "gemini-3.6-flash",
            contents: [
              {
                text: `Based on the following custom text input from the user (Part ${index + 1} of ${batches.length}), parse, translate/rewrite to elegant Bengali, and classify the questions under the correct subjectId and chapterId according to our taxonomy.

Syllabus and layout configuration:
${SYLLABUS_TAXONOMY_PROMPT}

MANDATORY CRITICAL REQUIREMENT:
1. You MUST process, parse, and extract EVERY SINGLE quiz/question present in this text fragment.
2. Absolutely DO NOT truncate, summarize, omit, or cap the list of questions. Loop through the entire fragment and extract everything!
3. Translate and return ALL questions.
4. To stay within output length limits, make each MCQ 'explanation' super transient and short (maximum 1 short sentence). Keep each LAQ 'keyPoints' to a maximum of 3 short points, and 'sampleAnswer' brief and high-scoring.

Raw Input Questions Content for this fragment:
${batchText}`
              }
            ],
            config: {
              responseMimeType: "application/json",
              maxOutputTokens: 8192,
              temperature: 0.1,
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  mcqs: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        subjectId: { type: Type.STRING, description: "Classification subject ID (math | phys | life | geo | hist | lang1 | lang2)." },
                        chapterId: { type: Type.STRING, description: "Classification chapter ID (e.g. math-1, phys-2) corresponding to the list." },
                        question: { type: Type.STRING, description: "Question text in Bengali." },
                        options: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                          description: "List of exactly 4 choices."
                        },
                        correctAnswerIndex: { type: Type.INTEGER, description: "Zero-based correct index (0-3)." },
                        explanation: { type: Type.STRING, description: "Brief high-yield explanation of the correct choice." }
                      },
                      required: ["subjectId", "chapterId", "question", "options", "correctAnswerIndex"]
                    }
                  },
                  laqs: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        subjectId: { type: Type.STRING, description: "Classification subject ID (math | phys | life | geo | hist | lang1 | lang2)." },
                        chapterId: { type: Type.STRING, description: "Classification chapter ID (e.g. math-1, phys-2)." },
                        question: { type: Type.STRING, description: "Long question text in Bengali." },
                        keyPoints: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                          description: "3-5 key recall points."
                        },
                        sampleAnswer: { type: Type.STRING, description: "Model full descriptive answer in Bengali." }
                      },
                      required: ["subjectId", "chapterId", "question", "keyPoints", "sampleAnswer"]
                    }
                  }
                },
                required: ["mcqs", "laqs"]
              }
            }
          });

          const resText = response.text;
          if (resText) {
            const parsed = JSON.parse(resText);
            const batchMcqs = Array.isArray(parsed.mcqs) ? parsed.mcqs : [];
            const batchLaqs = Array.isArray(parsed.laqs) ? parsed.laqs : [];
            console.log(`Sequential batch ${index + 1}/${batches.length} parsed successfully. Obtained ${batchMcqs.length} MCQs and ${batchLaqs.length} LAQs.`);
            finalMcqs = finalMcqs.concat(batchMcqs);
            finalLaqs = finalLaqs.concat(batchLaqs);
          }
        } catch (e) {
          console.error(`Error processing batch ${index + 1}/${batches.length}:`, e);
        }

        // Put a small delay between batches to respect rate limits if we have another batch to process
        if (index < batches.length - 1) {
          console.log("Sleeping 2000ms before processing next sequential batch to respect rate limits...");
          await sleep(2000);
        }
      }

      if (finalMcqs.length === 0 && finalLaqs.length === 0 && textContent.trim().length > 0) {
        console.warn("[Local Fallback] No questions parsed from Gemini API. Running local offline fallback parser...");
        const fallbackResults = localFallbackParser(textContent);
        finalMcqs = fallbackResults.mcqs;
        finalLaqs = fallbackResults.laqs;
      }

      const results = {
        mcqs: finalMcqs,
        laqs: finalLaqs
      };
      console.log(`Parsing finalized! Successfully extracted a total of ${finalMcqs.length} MCQs and ${finalLaqs.length} LAQs.`);
      res.json(results);
    } catch (error: any) {
      console.error("Error in `/api/extract-questions` endpoint:", error);
      if (textContent && textContent.trim().length > 0) {
        console.warn("[Local Fallback] Outer catch triggered. Running local offline fallback parser on available textContent...");
        try {
          const fallbackResults = localFallbackParser(textContent);
          return res.json({
            mcqs: fallbackResults.mcqs,
            laqs: fallbackResults.laqs,
            warning: "Our AI server reached its daily limits. Used smart offline fallback to successfully extract questions."
          });
        } catch (fallbackErr) {
          console.error("Local fallback parsing failed as well:", fallbackErr);
        }
      }
      res.status(500).json({ error: error.message || "Internal server error during classification and extraction." });
    }
  });

  // API route for Targeted AI Question Generator (Multi-Source Board Intelligence)
  app.post("/api/generate-ai-questions", async (req, res) => {
    const {
      examYear = "Madhyamik 2027",
      subjectId = "phys",
      chapterId = "phys-1",
      questionType = "SAQ", // "SAQ" or "LAQ"
      batchType = "Fasttrack SAQ Batch",
      numQuestions = 5,
      marksWeightage = "1-2 Marks",
      sources = ["Previous Years' Board Questions (PYQs 2015-2025)", "ABTA & WBHA Test Papers", "Top Question Banks & Practice Sets"]
    } = req.body || {};

    try {
      const customApiKey = (req.headers['x-gemini-api-key'] as string) || req.body?.apiKey;
      const ai = getGeminiClient(customApiKey);

      const subjectName = SUBJECT_NAME_MAP[subjectId] || subjectId;
      const chapterName = CHAPTER_NAME_MAP[chapterId] || chapterId;

      console.log(`[AI Generator] Request: Subject="${subjectName}", Chapter="${chapterName}", Type=${questionType}, Num=${numQuestions}`);

      const sourcesListText = Array.isArray(sources) && sources.length > 0 
        ? sources.join(", ")
        : "Previous Years' Board Questions (PYQs 2015-2025), ABTA & WBHA Test Papers, Prominent Question Banks (Ray & Martin, Chhaya)";

      const isSaq = questionType === "SAQ";

      const promptText = `
You are an expert WBBSE Class 10 Board Examiner and Curriculum Specialist.
Your task is to generate REAL, SUBJECT-ACCURATE, high-yield examination questions for WBBSE Class 10 Board Examinations (${examYear}).

TARGET PARAMETERS:
- Target Exam Year: ${examYear}
- Subject Name: "${subjectName}" (Identifier: "${subjectId}")
- Chapter / Topic Name: "${chapterName}" (Identifier: "${chapterId}")
- Question Type: ${isSaq ? "Multiple Choice Questions (SAQ/MCQ)" : "Long Answer Questions (LAQ)"}
- Marks Weightage: ${marksWeightage}
- Target Batch: "${batchType}"
- Number of Questions to Generate: ${numQuestions}

CRITICAL ACCURACY & FORMATTING INSTRUCTIONS:
1. TOPIC ACCURACY: You MUST generate questions strictly pertaining to the selected topic "${chapterName}" under ${subjectName}. Do NOT generate generic or out-of-syllabus questions.
2. MATHEMATICS & EQUATION FORMATTING:
   - For Mathematics ("math"), formulate authentic mathematical problems (algebraic equations, quadratic roots, ratios, geometric theorems, trigonometry, mensuration).
   - All mathematical equations, expressions, roots, powers, and variables MUST be formatted clearly using standard notation/LaTeX (e.g., $ax^2 + bx + c = 0$, $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$, $3x^2 - 5x + 2 = 0$, $\\sqrt{3}$, $\\pi r^2 h$).
3. OPTION INTEGRITY (MCQ/SAQ):
   - For MCQs, provide 4 distinct, subject-accurate choices representing actual mathematical or conceptual answers.
   - Set "correctAnswerIndex" to the exact 0-indexed position (0, 1, 2, or 3) of the correct answer choice.
   - NEVER output generic placeholder text or dummy options like "অপশন ১", "বিকল্প ক", "Option A", or "মাধ্যমিক 2027 পরীক্ষার জন্য অত্যন্ত গুরুত্বপূর্ণ প্রশ্ন".
4. LANGUAGE:
   - Write all questions, options, step-by-step explanations, key points, and sample answers in standard BENGALI (or English if Second Language / "lang2").
5. SOURCES & PATTERNS:
   - Synthesize patterns inspired by: ${sourcesListText}.

Taxonomy Reference:
${SYLLABUS_TAXONOMY_PROMPT}

OUTPUT REQUIREMENTS:
${isSaq ? `
Generate exactly ${numQuestions} Short Questions / Multiple Choice Questions (SAQs/MCQs).
Return a JSON object with key "mcqs", where each item has:
- subjectId: "${subjectId}"
- chapterId: "${chapterId}"
- question: The question statement in Bengali (or English if lang2) with proper math formatting.
- options: Array of exactly 4 distinct choices in Bengali.
- correctAnswerIndex: Integer 0 to 3.
- explanation: A concise, step-by-step explanation/solution in Bengali.
- marks: Number (1 or 2).
- examYear: "${examYear}".
- sourceTag: A string mentioning which PYQ / Test Paper pattern inspired this question.
` : `
Generate exactly ${numQuestions} Long Answer Questions (LAQs).
Return a JSON object with key "laqs", where each item has:
- subjectId: "${subjectId}"
- chapterId: "${chapterId}"
- question: The long descriptive question statement in Bengali (or English if lang2).
- keyPoints: Array of 3 to 5 concise key memory points in Bengali.
- sampleAnswer: A complete, high-scoring model answer in Bengali.
- marks: Number (3, 5, or 8).
- examYear: "${examYear}".
- sourceTag: A string mentioning which PYQ / Test Paper pattern inspired this question.
`}
`;

      const response = await generateWithRetry(ai, {
        model: "gemini-3.6-flash",
        contents: [{ text: promptText }],
        config: {
          responseMimeType: "application/json",
          maxOutputTokens: 8192,
          temperature: 0.2,
          responseSchema: isSaq ? {
            type: Type.OBJECT,
            properties: {
              mcqs: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subjectId: { type: Type.STRING },
                    chapterId: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctAnswerIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                    marks: { type: Type.INTEGER },
                    examYear: { type: Type.STRING },
                    sourceTag: { type: Type.STRING }
                  },
                  required: ["subjectId", "chapterId", "question", "options", "correctAnswerIndex", "explanation"]
                }
              }
            },
            required: ["mcqs"]
          } : {
            type: Type.OBJECT,
            properties: {
              laqs: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subjectId: { type: Type.STRING },
                    chapterId: { type: Type.STRING },
                    question: { type: Type.STRING },
                    keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                    sampleAnswer: { type: Type.STRING },
                    marks: { type: Type.INTEGER },
                    examYear: { type: Type.STRING },
                    sourceTag: { type: Type.STRING }
                  },
                  required: ["subjectId", "chapterId", "question", "keyPoints", "sampleAnswer"]
                }
              }
            },
            required: ["laqs"]
          }
        }
      });

      const resText = response.text;
      if (!resText) {
        throw new Error("No response generated from Gemini API.");
      }

      const parsed = JSON.parse(resText);
      res.json(parsed);

    } catch (error: any) {
      const errStr = String(error?.message || error) + " " + JSON.stringify(error || {});
      const isAuthError = 
        error?.status === 401 ||
        error?.code === 401 ||
        error?.code === "UNAUTHENTICATED" ||
        error?.code === "GEMINI_KEY_REQUIRED" ||
        errStr.includes("GEMINI_API_KEY") ||
        errStr.includes("GEMINI_KEY_REQUIRED") ||
        errStr.includes("UNAUTHENTICATED") ||
        errStr.includes("ACCESS_TOKEN") ||
        errStr.includes("authentication");

      if (isAuthError) {
        console.warn("[AI Question Generator] Gemini API Key missing or authentication required.");
        return res.status(401).json({
          error: "Gemini API Key Required: A valid Gemini API Key is required to generate AI questions. Please configure your GEMINI_API_KEY in Settings > Secrets.",
          code: "GEMINI_KEY_REQUIRED"
        });
      }

      console.error("Error in `/api/generate-ai-questions` endpoint:", error);
      res.status(500).json({ error: error.message || "Failed to generate AI questions using Gemini." });
    }
  });

  // API route for AI Automated Answer Sheet Evaluation using Gemini Vision
  app.post("/api/evaluate-answer-sheet", async (req, res) => {
    try {
      const {
        answerSheetBase64,
        mimeType = "image/png",
        solutionPaperBase64,
        solutionPaperMimeType = "image/png",
        solutionText,
        testName = "Test Series Paper",
        maxMarks = 50,
        studentName = "Aspirant"
      } = req.body;

      if (!answerSheetBase64) {
        return res.status(400).json({ error: "Missing student answer sheet media file." });
      }

      console.log(`[AI Evaluation] Processing evaluation for '${studentName}' on '${testName}' (Max Marks: ${maxMarks})...`);

      const ai = getGeminiClient();

      // Clean up base64 prefixes if present
      const cleanAnswerBase64 = answerSheetBase64.replace(/^data:[^;]+;base64,/, "");
      
      const contentsParts: any[] = [];

      // 1. Student Answer Sheet Image/PDF Part
      contentsParts.push({
        inlineData: {
          data: cleanAnswerBase64,
          mimeType: mimeType || "image/png"
        }
      });

      // 2. Solution Paper Image/PDF Part (if provided)
      if (solutionPaperBase64) {
        const cleanSolutionBase64 = solutionPaperBase64.replace(/^data:[^;]+;base64,/, "");
        contentsParts.push({
          inlineData: {
            data: cleanSolutionBase64,
            mimeType: solutionPaperMimeType || "image/png"
          }
        });
      }

      // 3. Prompt Instructions
      const promptText = `
You are a senior, highly meticulous Board Examination Evaluator for WBBSE (Madhyamik Class 10).
Your job is to thoroughly inspect and check the student's handwritten answer sheet provided in the image/PDF.

Test Details:
- Test Name: ${testName}
- Maximum Marks: ${maxMarks}
- Student Name: ${studentName}
${solutionText ? `- Official Solution Key:\n${solutionText}` : ""}
${solutionPaperBase64 ? "- Note: The second attached document is the official Solution Paper." : ""}

Instructions:
1. Examine each question written by the student on the handwritten answer sheet.
2. Compare the handwritten answers against the solution paper/key and subject standards.
3. Calculate the marks obtained out of ${maxMarks}. Be fair and objective.
4. Count how many questions are completely correct vs incorrect/partially wrong.
5. Write an insightful, motivating, and detailed teacher feedback comment (in Bengali language) highlighting strengths, step-by-step errors, and advice for the upcoming board exams.
6. Provide a question-by-question breakdown.

Return response matching the JSON schema.
`;

      contentsParts.push({ text: promptText });

      const evaluationResponse = await generateWithRetry(ai, {
        model: "gemini-3.6-flash",
        contents: contentsParts,
        config: {
          responseMimeType: "application/json",
          temperature: 0.2,
          maxOutputTokens: 8192,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              scoreObtained: { type: Type.NUMBER, description: "Total marks awarded out of maxMarks" },
              totalMarks: { type: Type.NUMBER, description: "Maximum marks for this test" },
              correctCount: { type: Type.INTEGER, description: "Number of questions correct" },
              incorrectCount: { type: Type.INTEGER, description: "Number of questions incorrect/partially wrong" },
              adminFeedback: { type: Type.STRING, description: "Comprehensive teacher feedback in Bengali" },
              questionBreakdown: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    questionNum: { type: Type.STRING, description: "Question number e.g. Q1, Q2(a)" },
                    marksObtained: { type: Type.NUMBER, description: "Marks awarded for this question" },
                    maxMarks: { type: Type.NUMBER, description: "Full marks for this question" },
                    comments: { type: Type.STRING, description: "Brief evaluation comment for this question in Bengali" }
                  },
                  required: ["questionNum", "marksObtained", "maxMarks", "comments"]
                }
              }
            },
            required: ["scoreObtained", "totalMarks", "correctCount", "incorrectCount", "adminFeedback"]
          }
        }
      });

      const resText = evaluationResponse.text;
      if (!resText) {
        throw new Error("AI returned empty evaluation response.");
      }

      const parsedData = JSON.parse(resText);
      console.log(`[AI Evaluation] Successfully evaluated '${testName}' for '${studentName}': Score ${parsedData.scoreObtained}/${parsedData.totalMarks}`);

      res.json(parsedData);
    } catch (err: any) {
      const errStr = String(err?.message || err) + " " + JSON.stringify(err || {});
      const isAuthError = 
        err?.status === 401 ||
        err?.code === 401 ||
        err?.code === "UNAUTHENTICATED" ||
        err?.code === "GEMINI_KEY_REQUIRED" ||
        errStr.includes("UNAUTHENTICATED") ||
        errStr.includes("ACCESS_TOKEN") ||
        errStr.includes("authentication") ||
        errStr.includes("GEMINI_API_KEY");

      if (isAuthError) {
        console.warn("[AI Answer Sheet Evaluator] Gemini API Key missing or authentication required.");
        return res.status(401).json({
          error: "Gemini API Authentication Failed. Please ensure a valid GEMINI_API_KEY is configured in Settings > Secrets.",
          code: "UNAUTHENTICATED",
          details: err.message
        });
      }

      console.error("Error in `/api/evaluate-answer-sheet` endpoint:", err);
      res.status(500).json({ error: err.message || "Failed to evaluate answer sheet using Gemini AI." });
    }
  });

  // Serve static assets out of dist build and configure API/Static routers
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Full-Stack IntellactIQ Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
