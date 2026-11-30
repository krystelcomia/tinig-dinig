import { config } from "dotenv";
config({ path: ".env.local" });

import { generateSpeech, generateText } from "ai";
import { put } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { FILIPINO_GENRES } from "../lib/constants";
import { buildSegmentsFromText, transcribeFilipinoAudio } from "../lib/stt";
import {
  genres,
  getDb,
  getPool,
  literaryPieces,
  mediaFiles,
  transcripts,
  transcriptSegments,
  user as userTable,
} from "./index";

interface TextPieceSeed {
  slug: string;
  title: string;
  authorOrSource: string;
  genreSlug: string;
  description: string;
  publicationInfo: string;
  keywords: string;
  isFeatured: boolean;
  isPublicSample: boolean;
  text: string;
  coverPrompt: string;
}

interface SpokenPieceSeed extends TextPieceSeed {
  spokenScript: string;
  voice?: string;
}

const TEXT_ONLY_PIECES: TextPieceSeed[] = [
  {
    slug: "kartilya-ng-katipunan",
    title: "Mga Aral ng Katipunan (Kartilya)",
    authorOrSource: "Emilio Jacinto",
    genreSlug: "panitikang-pilipino",
    description:
      "Mga gabay na tuntunin at prinsipyo ng Katipunan na nagtuturo ng dangal, pagkakapantay-pantay, at pag-ibig sa bayan.",
    publicationInfo: "1896 · Panitikang Himagsikan",
    keywords: "katipunan, emilio jacinto, dangal, kalayaan, bayan",
    isFeatured: true,
    isPublicSample: true,
    coverPrompt:
      "Minimalist editorial book cover illustration in deep navy blue, royal blue, and soft cream depicting an antique quill, open Filipino parchment scroll, and subtle dawn light, refined educational art style, no text",
    text: `Ang kabuhayang hindi ginugugol sa isang malaki at banal na kadahilanan ay kahoy na walang lilim, kundi damong makamandag.

Ang gawang magaling na nagbubuhat sa pagpipita sa sarili, at hindi sa talagang nasang gumawa ng kagalingan, ay di kabaitan.

Ang tunay na kabanalan ay ang pagkakawang-gawa, ang pag-ibig sa kapwa at ang isukat ang bawat kilos, gawa't pangungusap sa talagang Katuwiran.

Maitim man at maputi ang kulay ng balat, lahat ng tao'y magkakapantay; mangyayaring ang isa'y higtan sa dunong, sa yaman, sa ganda; ngunit di mahihigtan sa pagkatao.

Ang may mataas na kalooban inuuna ang puri sa pagpipita sa sarili; ang may hamak na kalooban inuuna ang pagpipita sa sarili sa puri.

Sa taong may hiya, salita'y panunumpa. Huwag mong sasayangin ang panahon; ang yamang nawala'y mangyayaring magbalik; ngunit panahong nagdaan na'y di na muli pang magdadaan.

Ipagtanggol mo ang inaapi, at kabakahin ang umaapi. Ang taong matalino'y ang may pag-iingat sa bawat sasabihin, at matutong ipaglihim ang dapat ipaglihim.`,
  },
  {
    slug: "pag-ibig-sa-tinubuang-lupa",
    title: "Pag-ibig sa Tinubuang Lupa",
    authorOrSource: "Andres Bonifacio",
    genreSlug: "tula",
    description:
      "Mga piling saknong mula sa dakilang tulang makabayan na nagpapahayag ng wagas na pagmamahal sa lupang sinilangan.",
    publicationInfo: "1896 · Kalayaan",
    keywords: "bonifacio, tula, tinubuang lupa, pagmamahal sa bayan",
    isFeatured: true,
    isPublicSample: true,
    coverPrompt:
      "Clean modern editorial illustration in deep navy, azure blue, and warm gold accents showing a stylized Philippine archipelago horizon at sunrise with gentle ocean waves and poetic motifs, no text",
    text: `Aling pag-ibig pa ang hihigit kaya sa pagkadalisay at pagkadakila gaya ng pag-ibig sa tinubuang lupa? Aling pag-ibig pa? Wala na nga, wala.

Ulit-ulitin mang basahin ng isip at isa-isahing talastasing pilit ang salita't buhay na limbag at titik ng sangkatauhan ito'y namamasid.

Banal na pag-ibig! Pag ikaw ang nukal sa tapat na puso ng sino't alinman, imbi't taong-gubat, maralita't mangmang, nagiging dakila at iginagalang.

Pagpupuring lubos ang palaging hangad sa bayan ng taong may dangal na ingat; umawit, tumula, kumatha't sumulat, kalakhan din niya'y isinisiwalat.

Walang mahalagang hindi inihandog ng may pusong mahal sa Bayang nagkupkop: dugo, yaman, dunong, katiisa't pagod, buhay ma'y abuting magkalagot-lagot.`,
  },
  {
    slug: "ang-ningning-at-ang-liwanag",
    title: "Ang Ningning at ang Liwanag",
    authorOrSource: "Emilio Jacinto",
    genreSlug: "sanaysay",
    description:
      "Isang mapanuring sanaysay mula sa Liwanag at Dilim na nagpapakita ng pagkakaiba ng panlabas na kinang at tunay na katotohanan.",
    publicationInfo: "1896 · Liwanag at Dilim",
    keywords: "sanaysay, ningning, liwanag, katotohanan, jacinto",
    isFeatured: false,
    isPublicSample: true,
    coverPrompt:
      "Elegant academic editorial cover illustration in deep navy and luminous sky blue depicting a bright lantern illuminating clear geometric paths while dazzling illusions fade away, clean modern art, no text",
    text: `Ang ningning ay nakakasilaw at nakasisira sa paningin. Ang liwanag ay kinakailangan ng mata, upang mapagwari ang buong katunayan ng mga bagay-bagay.

Ang bubog kung tinatamaan ng nag-aapoy na sikat ng araw ay nagniningning; ngunit sumusugat sa kamay ng nagaganyak na dumampot.

Ang ningning ay madaya. Ating hanapin ang liwanag; tayo'y huwag mabighani sa ningning. Sa katunayan ng masamang kaugalian: nagdaraan ang isang karwaheng maningning na hinihila ng kabayong matulin. Tayo'y magpupugay at ang isasaloob ay mahal na tao ang nakalulan. Datapwat marahil ay isang magnanakaw; marahil sa ilalim ng kanyang ipinatatanghal na kamahalan at mga hiyas na tinataglay ay natatago ang isang pusong sukaban.

Nagdaraan ang isang maralita na nagkukumahog ng mabigat na pasan. Tayo'y mapapangiti at isasaloob: saan kaya ninakaw? Datapwat maliwanag nating nakikita sa pawis ng kanyang noo at sa hapo ng kanyang katawan na siya'y nabubuhay sa sipag at kapagalang tunay.`,
  },
];

const SPOKEN_PIECES: SpokenPieceSeed[] = [
  {
    slug: "sa-aking-mga-kabata-audio",
    title: "Sa Aking mga Kabata",
    authorOrSource: "Tradisyunal / Iniuugnay kay Jose Rizal",
    genreSlug: "tula",
    description:
      "Isang klasikong tulang Pilipino tungkol sa pagmamahal sa sariling wika bilang tanda ng kalayaan at dangal ng bayan.",
    publicationInfo: "Klasikong Panitikang Pilipino",
    keywords: "wika, kabata, tula, kalayaan, filipino",
    isFeatured: true,
    isPublicSample: true,
    coverPrompt:
      "Refined literary editorial illustration in deep navy, royal blue, and sky cyan depicting a songbird soaring above open books and gentle soundwaves in morning light, no text",
    text: "",
    spokenScript:
      "Kapagka ang baya'y sadyang umiibig sa kanyang salitang kaloob ng langit, sanlang kalayaan nasa ring masapit katulad ng ibong nasa himpapawid. Pagka't ang salita'y isang kahatulan sa bayan, sa nayo't mga kaharian, at ang isang tao'y katulad, kabagay ng alin mang likha noong kalayaan. Ang hindi magmahal sa kanyang salita, mahigit sa hayop at malansang isda, kaya ang marapat pagyamaning kusa na tulad sa inang tunay na nagpala.",
  },
  {
    slug: "ang-pagong-at-ang-matsing-audio",
    title: "Ang Pagong at ang Matsing",
    authorOrSource: "Kuwentong-Bayang Pilipino",
    genreSlug: "pabula",
    description:
      "Isang pabulang nagtuturo ng kahalagahan ng katapatan, pagtitiyaga, at pagbabahagi sa kapwa sa halip na pagiging sakim.",
    publicationInfo: "Salaysay ng Panitikang Bayan",
    keywords: "pabula, pagong, matsing, aral, saging",
    isFeatured: true,
    isPublicSample: true,
    coverPrompt:
      "Warm modern blue-toned storybook illustration of a clever turtle beside a lush banana tree and river bank under clear sky blue light, editorial children's literature style, no text",
    text: "",
    spokenScript:
      "Isang araw, nakakita sina Pagong at Matsing ng isang puno ng saging na palutang-lutang sa ilog. Pinaghatian nila ito sa gitna. Kinuha ng sakim na Matsing ang itaas na bahagi na may mga dahon dahil inakala niyang agad itong mamumunga. Samantala, tahimik na itinanim ng matiyagang Pagong ang ibabang bahagi na may ugat. Pagkalipas ng ilang linggo, natuyo ang bahagi ng Matsing, ngunit namunga nang hitik ang puno ng Pagong. Doon naunawaan ng lahat na ang katapatan at tiyaga ang tunay na nagbubunga ng tagumpay.",
  },
  {
    slug: "alamat-ng-sampaguita-audio",
    title: "Alamat ng Sampaguita",
    authorOrSource: "Panitikang Bayan ng Luzon",
    genreSlug: "alamat",
    description:
      "Isang magiliw na alamat tungkol sa dalisay na pag-iibigan na pinagmulan ng mahalimuyak na pambansang bulaklak ng Pilipinas.",
    publicationInfo: "Kuwentong Bayan",
    keywords: "alamat, sampaguita, bulaklak, pangako, kultura",
    isFeatured: true,
    isPublicSample: false,
    coverPrompt:
      "Poetic blue and ivory editorial botanical illustration of white sampaguita blossoms glowing under soft twilight blue light, delicate heritage book art style, no text",
    text: "",
    spokenScript:
      "Noong unang panahon, may dalawang pusong tapat na nangako sa isa't isa na hindi maghihiwalay kailanman. Bago tumungo sa malayong paglalakbay ang binata, ibinulong niya sa dalaga: sumpa kita, hindi kita malilimutan. Nang magtagal at hindi na nakabalik ang binata, tumubo sa lugar ng kanilang tagpuan ang isang maliit at maputing bulaklak na may napakatamis na halimuyak. Mula sa binulong na sumpa kita, tinawag ito ng mga tao na sampaguita, ang sagisag ng wagas na pagmamahal.",
  },
];

async function generateCoverIfPossible(
  slug: string,
  prompt: string,
  adminId: string
): Promise<{ mediaFileId: string; url: string } | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) return null;

  try {
    const result = await generateText({
      model: "google/gemini-3.1-flash-image",
      prompt,
    });
    const imageFile = result.files?.find((f) => f.mediaType.startsWith("image/"));
    if (!imageFile) return null;

    const ext = imageFile.mediaType.includes("jpeg") ? "jpg" : "png";
    const blob = await put(
      `tinig-dinig/covers/${slug}-${Date.now()}.${ext}`,
      Buffer.from(imageFile.uint8Array),
      { access: "public", contentType: imageFile.mediaType }
    );

    const db = getDb();
    const [media] = await db
      .insert(mediaFiles)
      .values({
        url: blob.url,
        pathname: blob.pathname,
        fileName: `${slug}-cover.${ext}`,
        mimeType: imageFile.mediaType,
        fileSizeBytes: imageFile.uint8Array.byteLength,
        mediaKind: "cover",
        uploadedById: adminId,
      })
      .returning({ id: mediaFiles.id, url: mediaFiles.url });

    return { mediaFileId: media.id, url: media.url };
  } catch (err) {
    console.warn(`Cover generation skipped for ${slug}:`, err instanceof Error ? err.message : err);
    return null;
  }
}

async function generateAndTranscribeAudioIfPossible(
  seed: SpokenPieceSeed,
  adminId: string
): Promise<{
  mediaFileId: string;
  durationSeconds: number;
  transcriptText: string;
  segments: ReturnType<typeof buildSegmentsFromText>;
  sttProvider: string;
  sttModel: string;
  detectedLanguage: string;
} | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) return null;

  try {
    const speech = await generateSpeech({
      model: "elevenlabs/eleven-multilingual-v2",
      text: seed.spokenScript,
      outputFormat: "mp3",
    });

    const audioBytes = speech.audio.uint8Array;
    const blob = await put(
      `tinig-dinig/audio/${seed.slug}-${Date.now()}.mp3`,
      Buffer.from(audioBytes),
      { access: "public", contentType: "audio/mpeg" }
    );

    // Run real Filipino STT on the actual generated spoken audio!
    const stt = await transcribeFilipinoAudio({
      audioBytes,
      mimeType: "audio/mpeg",
    });

    if (!stt.ok) {
      console.warn(`STT check failed for ${seed.slug}:`, stt.error);
      return null;
    }

    const durationSeconds = Math.max(
      1,
      Math.round(stt.durationInSeconds ?? Math.ceil(seed.spokenScript.split(" ").length / 2.2))
    );

    const db = getDb();
    const [media] = await db
      .insert(mediaFiles)
      .values({
        url: blob.url,
        pathname: blob.pathname,
        fileName: `${seed.slug}.mp3`,
        mimeType: "audio/mpeg",
        fileSizeBytes: audioBytes.byteLength,
        durationSeconds,
        mediaKind: "audio",
        uploadedById: adminId,
      })
      .returning({ id: mediaFiles.id });

    return {
      mediaFileId: media.id,
      durationSeconds,
      transcriptText: stt.text,
      segments: stt.segments,
      sttProvider: stt.provider,
      sttModel: stt.model,
      detectedLanguage: stt.language,
    };
  } catch (err) {
    console.warn(`Audio seed skipped for ${seed.slug}:`, err instanceof Error ? err.message : err);
    return null;
  }
}

async function ensureUserAccount(params: {
  email: string;
  username: string;
  name: string;
  password: string;
  role: "admin" | "student";
  studentId: string | null;
  gradeOrSection?: string;
}): Promise<string> {
  const db = getDb();
  const [existing] = await db
    .select({ id: userTable.id })
    .from(userTable)
    .where(eq(userTable.email, params.email.toLowerCase()))
    .limit(1);

  if (existing) {
    return existing.id;
  }

  const { getAuth } = await import("../lib/auth");
  const created = await getAuth().api.createUser({
    body: {
      email: params.email.toLowerCase(),
      password: params.password,
      name: params.name,
      role: params.role === "admin" ? "admin" : undefined,
      data: {
        username: params.username.toLowerCase(),
        displayUsername: params.username,
        studentId: params.studentId,
        gradeOrSection: params.gradeOrSection ?? null,
        accountStatus: "active",
      },
    },
  });

  return created.user.id;
}

async function main() {
  const db = getDb();

  // 1. Seed 12 Filipino genres
  for (const g of FILIPINO_GENRES) {
    await db
      .insert(genres)
      .values(g)
      .onConflictDoUpdate({
        target: genres.slug,
        set: {
          name: g.name,
          description: g.description,
          iconKey: g.iconKey,
          sortOrder: g.sortOrder,
        },
      });
  }
  const allGenres = await db.select().from(genres);
  const genreBySlug = new Map(allGenres.map((g) => [g.slug, g.id]));
  console.log(`Seeded ${allGenres.length} Filipino genres.`);

  // 2. Seed Admin and Demo Student via Better Auth admin API
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@tinigdinig.ph";
  const adminUsername = process.env.SEED_ADMIN_USERNAME || "punongguro";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "TinigAdmin2026!";

  const adminId = await ensureUserAccount({
    email: adminEmail,
    username: adminUsername,
    name: "G. Rafael Magsaysay",
    password: adminPassword,
    role: "admin",
    studentId: null,
  });

  const studentId = await ensureUserAccount({
    email: "juan@tinigdinig.ph",
    username: "juan_delacruz",
    name: "Juan Dela Cruz",
    password: "StudentUser2026!",
    role: "student",
    studentId: "2026-00101",
    gradeOrSection: "Baitang 10 - Rizal",
  });
  await db
    .update(userTable)
    .set({ assignedAdminId: adminId, updatedAt: new Date() })
    .where(eq(userTable.id, studentId));
  console.log("Ensured Admin & Demo Student accounts (linked).");

  // 3. Seed authentic Text-Only literary pieces
  for (const item of TEXT_ONLY_PIECES) {
    const existing = await db
      .select({ id: literaryPieces.id })
      .from(literaryPieces)
      .where(eq(literaryPieces.slug, item.slug))
      .limit(1);
    if (existing.length > 0) continue;

    const genreId = genreBySlug.get(item.genreSlug);
    if (!genreId) continue;

    const cover = await generateCoverIfPossible(item.slug, item.coverPrompt, adminId);

    const [piece] = await db
      .insert(literaryPieces)
      .values({
        slug: item.slug,
        title: item.title,
        authorOrSource: item.authorOrSource,
        genreId,
        description: item.description,
        publicationInfo: item.publicationInfo,
        keywords: item.keywords,
        contentType: "text",
        coverMediaFileId: cover?.mediaFileId ?? null,
        coverImageUrl: cover?.url ?? null,
        durationSeconds: 0,
        status: "published",
        isFeatured: item.isFeatured,
        isPublicSample: item.isPublicSample,
        language: "fil",
        createdById: adminId,
        publishedAt: new Date(),
      })
      .returning();

    const [tr] = await db
      .insert(transcripts)
      .values({
        pieceId: piece.id,
        content: item.text,
        verificationStatus: "verified",
        verifiedById: adminId,
        verifiedAt: new Date(),
      })
      .returning();

    const segs = buildSegmentsFromText(item.text, 0);
    if (segs.length > 0) {
      await db.insert(transcriptSegments).values(
        segs.map((s) => ({
          transcriptId: tr.id,
          pieceId: piece.id,
          ...s,
        }))
      );
    }
    console.log(`Seeded text piece: ${item.title}`);
  }

  // 4. Seed spoken Filipino Audio pieces (only when real AI speech + STT succeeds!)
  for (const item of SPOKEN_PIECES) {
    const existing = await db
      .select({ id: literaryPieces.id })
      .from(literaryPieces)
      .where(eq(literaryPieces.slug, item.slug))
      .limit(1);
    if (existing.length > 0) continue;

    const genreId = genreBySlug.get(item.genreSlug);
    if (!genreId) continue;

    const audioData = await generateAndTranscribeAudioIfPossible(item, adminId);
    if (!audioData) {
      console.log(
        `Skipping spoken audio seed "${item.title}" because STT/TTS provider is not active yet.`
      );
      continue;
    }

    const cover = await generateCoverIfPossible(item.slug, item.coverPrompt, adminId);

    const [piece] = await db
      .insert(literaryPieces)
      .values({
        slug: item.slug,
        title: item.title,
        authorOrSource: item.authorOrSource,
        genreId,
        description: item.description,
        publicationInfo: item.publicationInfo,
        keywords: item.keywords,
        contentType: "audio",
        mediaFileId: audioData.mediaFileId,
        coverMediaFileId: cover?.mediaFileId ?? null,
        coverImageUrl: cover?.url ?? null,
        durationSeconds: audioData.durationSeconds,
        status: "published",
        isFeatured: item.isFeatured,
        isPublicSample: item.isPublicSample,
        language: "fil",
        createdById: adminId,
        publishedAt: new Date(),
      })
      .returning();

    const [tr] = await db
      .insert(transcripts)
      .values({
        pieceId: piece.id,
        rawGeneratedText: audioData.transcriptText,
        content: audioData.transcriptText,
        verificationStatus: "verified",
        sttProvider: audioData.sttProvider,
        sttModel: audioData.sttModel,
        detectedLanguage: audioData.detectedLanguage,
        verifiedById: adminId,
        verifiedAt: new Date(),
      })
      .returning();

    if (audioData.segments.length > 0) {
      await db.insert(transcriptSegments).values(
        audioData.segments.map((s) => ({
          transcriptId: tr.id,
          pieceId: piece.id,
          ...s,
        }))
      );
    }

    console.log(
      `Seeded verified spoken audio piece: ${item.title} (${audioData.sttModel}, ${audioData.durationSeconds}s)`
    );
  }

  console.log("Database seed completed cleanly.");
  await getPool().end();
}

main().catch(async (err) => {
  console.error("Seed failed:", err);
  await getPool().end();
  process.exit(1);
});
