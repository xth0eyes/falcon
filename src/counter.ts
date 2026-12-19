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
