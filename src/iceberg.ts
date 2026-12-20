const ICEBERG_TOKEN: string = "8960129839:AAFI8bGgpYIbiQIMz4iLdwNqRlclyKYtzd0";

import { Bot } from "grammy";
import { Update } from "@grammyjs/types";
import { fastify as fast } from "fastify";
import { CountManager, detectBank } from "./counter";
import { randomUUID } from "crypto";
import { existsSync, mkdirSync, createWriteStream } from "fs";
import { unlink, readFile, stat } from "fs/promises";
import axios from "axios";
import path from "path";

const iceberg = new Bot(ICEBERG_TOKEN);
const countManager = new CountManager();
const fastify = fast({ logger: true });
const upload_path = path.join(__dirname, ".uploads");

if (!existsSync(upload_path)){
    mkdirSync(upload_path, { recursive: true });
}

async function isUserInChannel(
  channelUsername: string,
  userId: number
): Promise<boolean> {
  try {
    const member = await iceberg.api.getChatMember(channelUsername, userId);
    const status = member.status;
    
    if (status === "creator" || status === "administrator" || status === "member") {
      return true;
    }
    
    if (status === "restricted") {
      return "is_member" in member ? member.is_member : false;
    }

    return false;
  } catch (error) {
    console.error("خطا در بررسی عضویت:", error);
    return false;
  }
}

function attachPatterns(text: string){
  const patterns = {
    // links: text.match(/https?:\/\/[^\s]+/g),
    numbers: text.match(/(?<!\d)(?:\+?98|0)9\d{9,12}(?!\d)/g),
    gmails: text.match(/[a-zA-Z0-9._%+-]+@gmail\.com/g),
    cards: text.match(/\b\d{16}\b/g),
    ipv4: text.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g),
    ipv6: text.match(/\b(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}\b/g),
  }
  return patterns;
}

function validateIranianNationalCode(code: string) {
  if (!/^[1-9]\d{9}$/.test(code)) return false

  const digits = code.split('').map(Number)
  const sum = digits.slice(0, 9).reduce((acc, d, i) => acc + d * (10 - i), 0)
  const remainder = sum % 11

  const checksum = digits[9]
  if (remainder < 2) {
    return checksum === remainder
  } else {
    return checksum === 11 - remainder
  }
}

function extractValidNationalCodes(textx: string) {
  const candidates = textx.match(/\b[1-9]\d{9}\b/g) || []
  return candidates.filter(validateIranianNationalCode)
}

export function chunkList<T>(list: T[], chunk_size: number = 20): T[][] {
    let chunks: T[][] = [];
    for (let _0 = 0;_0 <= list.length; _0 += chunk_size){
        chunks.push(
            list.slice(_0, _0 + chunk_size)
        );
    }

    chunks = chunks.filter(_ch => _ch.length > 0);
    return chunks;
}

fastify.post("/webhook", async (req, res) => {
    res.send("OK");
    const update = req.body as Update;

    if (update){
        if (update.message){
            if (update.message.text){
                if (update.message.text.startsWith("/start")){
                    const is_ = await isUserInChannel("@beSpaceX", update.message.from.id);
                    if (!is_){
                        await iceberg.api.sendMessage(
                            update.message.chat.id,
                            createFont("🖌️ | please join channel first"),
                            {
                                reply_parameters: {
                                    message_id: update.message.message_id
                                },
                                reply_markup: {
                                    inline_keyboard: [
                                        [
                                            { text: "SpaceX", url: "https://t.me/beSpaceX" }
                                        ]
                                    ]
                                }
                            }
                        );
                        return;
                    }
                    await iceberg.api.sendMessage(
                        update.message.chat.id,
                        createFont("🔊 | Falcon is active to extract everything you want\n\n🔸 | reply استخراج or `extract` on a text document to see\n\n🐳 | ") + `<a href="https://t.me/beSpaceX">${createFont("SpaceX")}</a>`,
                        {
                            reply_parameters: {
                                message_id: update.message.message_id
                            },
                            parse_mode: "HTML"
                        }
                    );
                    return;
                } else if (["extract", "استخراج"].includes(update.message.text)){
                    const is_ = await isUserInChannel("@beSpaceX", update.message.from.id);
                    if (!is_){
                        await iceberg.api.sendMessage(
                            update.message.chat.id,
                            createFont("🖌️ | please join channel first"),
                            {
                                reply_parameters: {
                                    message_id: update.message.message_id
                                },
                                reply_markup: {
                                    inline_keyboard: [
                                        [
                                            { text: "SpaceX", url: "https://t.me/beSpaceX" }
                                        ]
                                    ]
                                }
                            }
                        );
                        return;
                    }

                    if (!update.message.reply_to_message){
                        await iceberg.api.sendMessage(
                            update.message.chat.id,
                            "📌 please reply",
                            {
                                reply_parameters: {
                                    message_id: update.message.message_id
                                }
                            }
                        );
                        return;
                    }

                    if (!update.message.reply_to_message.document){
                        await iceberg.api.sendMessage(
                            update.message.chat.id,
                            "📌 replied message does not contain any document",
                            {
                                reply_parameters: {
                                    message_id: update.message.message_id
                                }
                            }
                        );
                        return;
                    } else if (update.message.reply_to_message.document.mime_type !== "text/plain"){
                        await iceberg.api.sendMessage(
                            update.message.chat.id,
                            "📌 replied document is not a text file",
                            {
                                reply_parameters: {
                                    message_id: update.message.message_id
                                }
                            }
                        );
                        return;
                    } else {
                        await iceberg.api.sendMessage(
                            update.message.chat.id,
                            createFont("🚀 downloading text file ..."),
                            {
                                reply_parameters: {
                                    message_id: update.message.message_id
                                }
                            }
                        ).then(async (sentMsg) => {
                            const file_name = randomUUID() + ".txt";
                            const file_path = path.join(upload_path, file_name);
                            const file_stream = createWriteStream(file_path);
                            const file_object = await iceberg.api.getFile(update.message!.reply_to_message!.document!.file_id);
                            const file_link = buildFileUrl(file_object.file_path!, ICEBERG_TOKEN);

                            try {
                                const response = await axios({
                                    url: file_link,
                                    method: "GET",
                                    responseType: "stream"
                                });

                                response.data.pipe(file_stream);

                                await new Promise((resolve, reject) => {
                                    file_stream.on("finish", async () => {
                                        await countManager.countFile();
                                        const contents = await readFile(file_path);
                                        const file_contents = contents.toString()
                                        .replace("۰", "0")
                                        .replace("۱", "1")
                                        .replace("۲", "2")
                                        .replace("۳", "3")
                                        .replace("۴"," 4")
                                        .replace("۵", "5")
                                        .replace("۶", "6")
                                        .replace("۷", "7")
                                        .replace("۸", "8")
                                        .replace("۹", "9");
                                        if (file_contents) await unlink(file_path);

                                        const multiple_extractions = attachPatterns(file_contents);
                                        let valid_national_codes = extractValidNationalCodes(file_contents);

                                        // if (multiple_extractions.links){
                                        //     (multiple_extractions.links as any) = [...new Set(multiple_extractions.links)];
                                        // }

                                        if (multiple_extractions.numbers){
                                            (multiple_extractions.numbers as any) = [...new Set(multiple_extractions.numbers)];
                                        }

                                        if (multiple_extractions.gmails){
                                            (multiple_extractions.gmails as any) = [...new Set(multiple_extractions.gmails)];
                                        }


                                        if (multiple_extractions.cards){
                                            (multiple_extractions.cards as any) = [...new Set(multiple_extractions.cards)];
                                        }


                                        if (multiple_extractions.ipv4){
                                            (multiple_extractions.ipv4 as any) = [...new Set(multiple_extractions.ipv4)];
                                        }

                                        if (multiple_extractions.ipv6){
                                            (multiple_extractions.ipv6 as any) = [...new Set(multiple_extractions.ipv6)];
                                        }

                                        if (valid_national_codes){
                                            valid_national_codes = [...new Set(valid_national_codes)];
                                        }

                                        // await countManager.countLink(multiple_extractions.links?.length ?? 0);
                                        await countManager.countNumber(multiple_extractions.numbers?.length ?? 0);
                                        await countManager.countGmail(multiple_extractions.gmails?.length ?? 0);
                                        await countManager.countCard(multiple_extractions.cards?.length ?? 0);
                                        await countManager.countIPV4(multiple_extractions.ipv4?.length ?? 0);
                                        await countManager.countIPV6(multiple_extractions.ipv6?.length ?? 0);
                                        await countManager.countNationalCode(valid_national_codes.length);

                                        let allExtractedItems: string[] = [createFont(`🚀 detail of extracted objects\n\n`)];
                                        let numb = 0;

                                        // multiple_extractions.links?.forEach(l => allExtractedItems.push(`🔗 ${l}`));
                                        if (multiple_extractions.numbers){
                                            allExtractedItems[numb]! += `☎️ | شماره ها [${multiple_extractions.numbers.length}]\n<blockquote expandable>`;
                                            multiple_extractions.numbers?.forEach(n => {
                                                if (allExtractedItems[numb]!.length < 3800){
                                                    allExtractedItems[numb]! += `\n📞 - <code>${n}</code>`;
                                                } else {
                                                    allExtractedItems[numb]! += `</blockquote>`;
                                                    numb++;
                                                    allExtractedItems.push("<blockquote expandable>");
                                                    allExtractedItems[numb]! += `\n📞 - <code>${n}</code>`;
                                                }
                                            });
                                        }
                                        if (multiple_extractions.gmails){
                                            allExtractedItems[numb]! += `</blockquote>\n\n📝 | جیمیل ها [${multiple_extractions.gmails.length}]\n<blockquote expandable>`;
                                            multiple_extractions.gmails?.forEach(g => {
                                                if (allExtractedItems[numb]!.length < 3800){
                                                    allExtractedItems[numb]! += `\n📧 - ${g}`;
                                                } else {
                                                    allExtractedItems[numb]! += `</blockquote>`;
                                                    numb++;
                                                    allExtractedItems.push("<blockquote expandable>");
                                                    allExtractedItems[numb]! += `\n📧 - ${g}`;
                                                }
                                            });
                                        }
                                        if (multiple_extractions.cards){
                                            allExtractedItems[numb]! += `</blockquote>\n\n🏦 | کارت ها [${multiple_extractions.cards.length}]\n<blockquote expandable>`;
                                            multiple_extractions.cards?.forEach(c => {
                                                const b = detectBank(c);
                                                if (allExtractedItems[numb]!.length < 3800){
                                                    allExtractedItems[numb]! += `\n\n💳 - <code>${c}</code> | ${b}`;
                                                } else {
                                                    allExtractedItems[numb]! += `</blockquote>`;
                                                    numb++;
                                                    allExtractedItems.push("<blockquote expandable>");
                                                    allExtractedItems[numb]! += `\n\n💳 - <code>${c}</code> | ${b}`;
                                                }
                                            });
                                        }
                                        if (multiple_extractions.ipv4){
                                            allExtractedItems[numb]! += `</blockquote>\n\n🪭 | آیپی ها (v4) [${multiple_extractions.ipv4.length}]\n<blockquote expandable>`;
                                            multiple_extractions.ipv4?.forEach(ip => {
                                                if (allExtractedItems[numb]!.length < 3800){
                                                    allExtractedItems[numb]! += `\n🌐 - ${ip}`;
                                                } else {
                                                    allExtractedItems[numb]! += `</blockquote>`;
                                                    numb++;
                                                    allExtractedItems.push("<blockquote expandable>");
                                                    allExtractedItems[numb]! += `\n🌐 - ${ip}`;
                                                }
                                            });
                                        }
                                        if (multiple_extractions.ipv6){
                                            allExtractedItems[numb]! += `</blockquote>\n\n💠 | آیپی ها (v6) [${multiple_extractions.ipv6.length}]\n<blockquote expandable>`;
                                            multiple_extractions.ipv6?.forEach(ip => {
                                                if (allExtractedItems[numb]!.length < 3800){
                                                    allExtractedItems[numb]! += `\n🌐 - ${ip}`;
                                                } else {
                                                    allExtractedItems[numb]! += `</blockquote>`;
                                                    numb++;
                                                    allExtractedItems.push("<blockquote expandable>");
                                                    allExtractedItems[numb]! += `\n🌐 - ${ip}`;
                                                }
                                            });
                                        }
                                        if (valid_national_codes.length > 0){
                                            allExtractedItems[numb]! += `</blockquote>\n\n🔢 | کد ملی ها [${valid_national_codes.length}]\n<blockquote expandable>`;
                                            valid_national_codes.forEach(n => {
                                                if (allExtractedItems[numb]!.length < 3800){
                                                    allExtractedItems[numb]! += `\n🆔 - ${n}`;
                                                } else {
                                                    allExtractedItems[numb]! += `</blockquote>`;
                                                    numb++;
                                                    allExtractedItems.push("<blockquote expandable>");
                                                    allExtractedItems[numb]! += `\n🆔 - ${n}`;
                                                }
                                            });
                                        }
                                        if (!allExtractedItems[allExtractedItems.length - 1]?.endsWith("</blockquote>")) allExtractedItems[numb]! += "</blockquote>";

                                        await iceberg.api.deleteMessage(sentMsg.chat.id, sentMsg.message_id);
                                        for (let txt of allExtractedItems){
                                            txt += createFont("\n\n🐳 | ") + `<a href="https://t.me/beSpaceX">${createFont("SpaceX")}</a>`;
                                            await iceberg.api.sendMessage(
                                                update.message!.chat.id,
                                                txt,
                                                {
                                                    parse_mode: "HTML"
                                                }
                                            );
                                        }
                                    });

                                    file_stream.on("error", async (err) => {
                                        await iceberg.api.sendMessage(
                                            update.message!.chat.id,
                                            createFont(`🔴 | ${err.message}`),
                                            {
                                                reply_parameters: {
                                                    message_id: update.message!.message_id
                                                }
                                            }
                                        );
                                        if (!file_stream.closed) file_stream.close();
                                        if (existsSync(file_path)) await unlink(file_path);
                                    });

                                    response.data.on("error", async (err: any) => {
                                        await iceberg.api.sendMessage(
                                            update.message!.chat.id,
                                            createFont(`🔴 | ${err instanceof Error ? err.message : err}`),
                                            {
                                                reply_parameters: {
                                                    message_id: update.message!.message_id
                                                }
                                            }
                                        );
                                        if (!file_stream.closed) file_stream.close();
                                        if (existsSync(file_path)) await unlink(file_path);
                                    });
                                });
                            } catch (e) {
                                await iceberg.api.sendMessage(
                                    update.message!.chat.id,
                                    createFont(`🔴 | ${e instanceof Error ? e.message : e}`),
                                    {
                                        reply_parameters: {
                                            message_id: update.message!.message_id
                                        }
                                    }
                                );
                                if (!file_stream.closed) file_stream.close();
                                if (existsSync(file_path)) await unlink(file_path);
                            }
                        }).catch(async (err) => {
                            await iceberg.api.sendMessage(
                                update.message!.chat.id,
                                createFont(`🔴 | error while working on process`),
                                {
                                    reply_parameters: {
                                        message_id: update.message!.message_id
                                    }
                                }
                            );

                            console.error(err);
                        });
                    }
                } else if (update.message.text.startsWith("/stats")){
                    const is_ = await isUserInChannel("@beSpaceX", update.message.from.id);
                    if (!is_){
                        await iceberg.api.sendMessage(
                            update.message.chat.id,
                            createFont("🖌️ | please join channel first"),
                            {
                                reply_parameters: {
                                    message_id: update.message.message_id
                                },
                                reply_markup: {
                                    inline_keyboard: [
                                        [
                                            { text: "SpaceX", url: "https://t.me/beSpaceX" }
                                        ]
                                    ]
                                }
                            }
                        );
                        return;
                    }

                    const file_stat = await stat(countManager.counterStorageABSPath);
                    const file_last_modified_ms = file_stat.mtimeMs;
                    const last_modified_in = Date.now() - file_last_modified_ms;
                    const count_manager_stat = countManager.fetchStat;

                    await iceberg.api.sendMessage(
                        update.message.chat.id,
                        createFont(`📄 | files downloaded [ ${count_manager_stat.files} ]`) + `\n\n<blockquote>` + createFont(`🔗 | links [ ${count_manager_stat.links} ]\n💳 | cards [ ${count_manager_stat.cards} ]\n🫧 | numbers [ ${count_manager_stat.numbers} ]\n✉️ | gmails [ ${count_manager_stat.gmails} ]\n🍀 | ipv4 [ ${count_manager_stat.ipv4} ]\n6️🛜 | ipv6 [ ${count_manager_stat.ipv6} ]\n🧑🏻‍🏭 | national codes [ ${count_manager_stat.ncodes} ]`) + `</blockquote>` + createFont(`\n\n⌛ | last modify in ${Math.trunc(parseInt(last_modified_in.toString()) / 1000)} seconds ago`) + createFont("\n\n🐳 | ") + `<a href="https://t.me/beSpaceX">${createFont("SpaceX")}</a>`,
                        {
                            parse_mode: "HTML"
                        }
                    );
                }
            }
        }
    }
});

fastify.listen({ port: 4005, host: "127.0.0.1" }, (err, addr) => {
    if (err){
        console.error(err.message);
    }

    console.log(`addr [ ${addr} ]`);
});

const translation_table = {
    "q": "ǫ", "w": "ᴡ", "e": "ᴇ",
    "r": "ʀ", "t": "ᴛ", "y": "ʏ",
    "u": "ᴜ", "i": "ɪ", "o": "ᴏ",
    "p": "ᴘ", "a": "ᴀ", "s": "s",
    "d": "ᴅ", "f": "ғ", "g": "ɢ",
    "h": "ʜ", "j": "ᴊ", "k": "ᴋ",
    "l": "ʟ", "z": "ᴢ", "x": "x",
    "c": "ᴄ", "v": "ᴠ", "b": "ʙ",
    "n": "ɴ", "m": "ᴍ", "1": "𝟏",
    "2": "𝟐", "3": "𝟑", "4": "𝟒",
    "5": "𝟓", "6": "𝟔", "7": "𝟕",
    "8": "𝟖", "9": "𝟗", "0": "𝟎"
};

function createFont(str: string): string {
    str = str.split("").map(_ => ((translation_table as any)[_] ?? _)).join("");
    return str;
}

function buildFileUrl(file_path: string, bot_token: string): string {
    return `https://api.telegram.org/file/bot${bot_token}/${file_path}`;
}
// v724DVdNlajS