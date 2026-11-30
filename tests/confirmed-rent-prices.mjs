import assert from 'node:assert/strict';
import {extractRentPricing} from '../lib/source-pricing.mjs';
import {trustedDraft} from '../lib/trusted-intake.mjs';
const opts={allowIncomplete:true,allowUncertain:true};
const villa='Cho thuê biệt thự 200m² × 3 tầng + 1 tum, giá 110 triệu/tháng\nĐịa chỉ: Số 17-TT6D, Tây Nam Linh Đàm, Hoàng Mai\nDiện tích: 200m²\nGiá thuê: 110 triệu đồng/tháng\nGiá sang nhượng: 3,5 tỷ đồng';
const transfer='Sang nhượng quán ăn Hoàng Mai – 2 tầng, giá 150 triệu\nDiện tích: 90m² × 2 tầng\nGiá thuê nhà: 22 triệu đồng/tháng\nGiá sang nhượng: 150 triệu đồng\nGHI CHÚ NỘI BỘ\nPhí môi giới sang nhượng 10 triệu';
for(const [source,price]of [[villa,110],[transfer,22]]){assert.equal(extractRentPricing(source,opts).price,price);const d=await trustedDraft({text:source});assert.equal(d.public_data.price,price);assert(!d.public_data.notes.some(n=>/Giá thuê đang cập nhật/.test(n)));assert(!/150 triệu|3,5 tỷ/.test(d.public_data.description));}
const unit='Diện tích: 500m², giá 150k/m²/tháng\nTổng giá thuê khoảng 75 triệu/tháng';assert.equal(extractRentPricing(unit,opts).price,75);assert.equal(extractRentPricing(unit.replace('75 triệu','80 triệu'),opts).price,null);
assert.equal(extractRentPricing('Diện tích 500m²\nGiá thuê khoảng 75 triệu/tháng',opts).price,null);
assert.equal(extractRentPricing('Diện tích 100m²\nGiá thuê 20–25 triệu/tháng',opts).price,null);
assert.equal(extractRentPricing('Diện tích 100m²\nGiá thuê 20 triệu/tháng\nGiá thuê 25 triệu/tháng',opts).price,null);
console.log('PASS recent rent regressions: address TT6D is not money; transfer headline does not override rent; exact unit totals validate approximate summary; genuine uncertainty retained.');
