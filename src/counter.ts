import fs from "fs";
import path from "path";

export class CountManager {
    private files: number = 0;
    private links: number = 0;
    private numbers: number = 0;
    private gmails: number = 0;
    private cards: number = 0;
    private ipv4: number = 0;
    private ipv6: number = 0;
    private national_codes: number = 0;

    private has_changed: boolean = false;
    private counter_storage_path: string = path.join(__dirname, "counter_storage.iceberg");

    constructor(){
        if (!fs.existsSync(this.counter_storage_path)){
            fs.writeFileSync(this.counter_storage_path, JSON.stringify({ files: 0, links: 0, numbers: 0, gmails: 0, cards: 0, ipv4: 0, ipv6: 0, national_codes: 0 }));
        } else {
            const content = JSON.parse(fs.readFileSync(this.counter_storage_path).toString());

            this.files = content.files ?? 0;
            this.links = content.links ?? 0;
            this.numbers = content.numbers ?? 0;
            this.gmails = content.gmails ?? 0;
            this.cards = content.cards ?? 0;
            this.ipv4 = content.ipv4 ?? 0;
            this.ipv6 = content.ipv6 ?? 0;
            this.national_codes = content.national_codes ?? 0;
        }

        this.storeCounts();
    }

    async countFile(count: number = 1){
        this.files += count;
        if (!this.has_changed) this.has_changed = true;
        return this.files;
    }

    async countLink(count: number = 1){
        this.links += count;
        if (!this.has_changed) this.has_changed = true;
        return this.links;
    }

    async countNumber(count: number = 1){
        this.numbers += count;
        if (!this.has_changed) this.has_changed = true;
        return this.numbers;
    }

    async countGmail(count: number = 1){
        this.gmails += count;
        if (!this.has_changed) this.has_changed = true;
        return this.gmails;
    }

    async countCard(count: number = 1){
        this.cards += count;
        if (!this.has_changed) this.has_changed = true;
        return this.cards;
    }

    async countIPV4(count: number = 1){
        this.ipv4 += count;
        if (!this.has_changed) this.has_changed = true;
        return this.ipv4;
    }

    async countIPV6(count: number = 1){
        this.ipv6 += count;
        if (!this.has_changed) this.has_changed = true;
        return this.ipv6;
    }

    async countNationalCode(count: number = 1){
        this.national_codes += count;
        if (!this.has_changed) this.has_changed = true;
        return this.national_codes;
    }

    private storeCounts(){
        setInterval(async () => {
            if (this.has_changed){
                this.has_changed = false;
                await fs.promises.writeFile(this.counter_storage_path, JSON.stringify({
                    files: this.files,
                    links: this.links,
                    numbers: this.numbers,
                    gmails: this.gmails,
                    cards: this.cards,
                    ipv4: this.ipv4,
                    ipv6: this.ipv6,
                    national_codes: this.national_codes
                }, null, 4));
            }
        }, 30000);
    }

    get counterStorageABSPath(): string {
        return this.counter_storage_path;
    }

    get fetchStat(): {
            files: number
            links: number
            numbers: number
            gmails: number
            cards: number
            ipv4: number
            ipv6: number
            ncodes: number
        } {
        return {
            files: this.files,
            links: this.links,
            numbers: this.numbers,
            gmails: this.gmails,
            cards: this.cards,
            ipv4: this.ipv4,
            ipv6: this.ipv6,
            ncodes: this.national_codes
        }
    }
}

type BankName =
  | "بانک ملی ایران"
  | "بانک ملت"
  | "بانک صادرات ایران"
  | "بانک سپه"
  | "بانک تجارت"
  | "بانک مسکن"
  | "بانک کشاورزی"
  | "بانک رفاه کارگران"
  | "پست بانک ایران"
  | "بانک توسعه تعاون"
  | "بانک توسعه صادرات"
  | "بانک صنعت و معدن"
  | "بانک اقتصاد نوین"
  | "بانک پارسیان"
  | "بانک پاسارگاد"
  | "بانک سامان"
  | "بانک سینا"
  | "بانک سرمایه"
  | "بانک شهر"
  | "بانک دی"
  | "بانک ایران زمین"
  | "بانک قرض‌الحسنه رسالت"
  | "بانک قرض‌الحسنه مهر ایران"
  | "بانک گردشگری"
  | "بانک کارآفرین"
  | "بانک آینده"
  | "بانک انصار"
  | "ناشناخته";

const bankBinMap: Record<string, BankName> = {
  // بانک ملی
  "603799": "بانک ملی ایران",
  "170019": "بانک ملی ایران",

  // بانک ملت
  "610433": "بانک ملت",
  "991975": "بانک ملت",

  // بانک صادرات
  "603769": "بانک صادرات ایران",

  // بانک سپه
  "589210": "بانک سپه",

  // بانک تجارت
  "627353": "بانک تجارت",
  "585983": "بانک تجارت",

  // بانک مسکن
  "628023": "بانک مسکن",

  // بانک کشاورزی
  "603770": "بانک کشاورزی",
  "639217": "بانک کشاورزی",

  // بانک رفاه
  "589463": "بانک رفاه کارگران",

  // پست بانک
  "627760": "پست بانک ایران",

  // توسعه تعاون
  "502908": "بانک توسعه تعاون",

  // توسعه صادرات
  "627648": "بانک توسعه صادرات",
  "207177": "بانک توسعه صادرات",

  // صنعت و معدن
  "627961": "بانک صنعت و معدن",

  // اقتصاد نوین
  "627412": "بانک اقتصاد نوین",

  // پارسیان
  "622106": "بانک پارسیان",
  "639194": "بانک پارسیان",
  "627884": "بانک پارسیان",

  // پاسارگاد
  "502229": "بانک پاسارگاد",
  "639347": "بانک پاسارگاد",

  // سامان
  "621986": "بانک سامان",

  // سینا
  "639346": "بانک سینا",

  // سرمایه
  "639607": "بانک سرمایه",

  // شهر
  "502806": "بانک شهر",
  "504706": "بانک شهر",

  // دی
  "502938": "بانک دی",

  // ایران زمین
  "505785": "بانک ایران زمین",

  // رسالت
  "504172": "بانک قرض‌الحسنه رسالت",

  // مهر ایران
  "606373": "بانک قرض‌الحسنه مهر ایران",

  // گردشگری
  "505416": "بانک گردشگری",
  "505426": "بانک گردشگری",

  // کارآفرین
  "627488": "بانک کارآفرین",
  "502910": "بانک کارآفرین",

  // آینده
  "636214": "بانک آینده",

  // انصار (ادغام در سپه)
  "627381": "بانک انصار",
};

export function detectBank(cardNumber: string): BankName {
  const cleaned = cardNumber.replace(/\D/g, "");

  if (cleaned.length < 6) {
    return "ناشناخته";
  }

  const bin = cleaned.slice(0, 6);
  return bankBinMap[bin] ?? "ناشناخته";
}
