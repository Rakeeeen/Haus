import { describe, expect, it } from 'vitest';
import { readBankSms } from '@/domain/finance/bankSms';

// The banks' own wordings, with made-up names, numbers and references.
describe('readBankSms', () => {
  it('National Bank: a transfer out of the account, and into it', () => {
    expect(readBankSms('تم تنفيذ تحويل لحظي من حسابكم رقم 1111 بمبلغ 145.00 جم إلى SARA M**** رقم مرجعي 100000000001 يوم 12-12 الساعة 09:55 للمزيد اتصل بـ 19623'))
      .toEqual({ bank: 'ahly_main', type: 'withdraw', amount: 145, instant: true, party: 'SARA M****', ref: '100000000001' });
    expect(readBankSms('تم إضافة تحويل لحظي لحسابكم رقم 1111 بمبلغ 40.00 جم من SARA ALI رقم مرجعي 100000000002 يوم 12-10 الساعة 16:08 للمزيد اتصل بـ 19623'))
      .toMatchObject({ bank: 'ahly_main', type: 'deposit', amount: 40, party: 'SARA ALI' });
  });

  it('National Bank: the prepaid card, sending and paying with Arabic digits', () => {
    expect(readBankSms('تم تنفيذ تحويل لحظي من بطاقتكم مسبقة الدفع بمبلغ 40.00 جم إلى سارة م*** رقم مرجعي 100000000003 يوم 12-10 الساعة 16:08 للمزيد اتصل بـ 19623'))
      .toMatchObject({ bank: 'ahly_meeza', type: 'withdraw', amount: 40 });
    expect(readBankSms('تم خصم EGP 1473 من بطاقة المدفوعة مقدما رقم 1111 عند Some Top Up APP Cai يوم 09/12/26 الساعه 01:15 المتاح 345.21EGP للمزيد إتصل ب ١٩٦٢٣'))
      .toEqual({ bank: 'ahly_meeza', type: 'withdraw', amount: 1473, instant: false, party: 'Some Top Up APP Cai', balance: 345.21 });
    // The same payment with the currency after the amount, as it also arrives.
    expect(readBankSms('تم خصم 1615 EGP من بطاقة المدفوعة مقدما رقم 1111 عند Some Top Up APP   Cai يوم 24/12/26 الساعه 16:10 المتاح 393.71EGP للمزيد إتصل ب ١٩٦٢٣'))
      .toEqual({ bank: 'ahly_meeza', type: 'withdraw', amount: 1615, instant: false, party: 'Some Top Up APP Cai', balance: 393.71 });
  });

  it('Banque Misr: transfers, and card payments in both languages', () => {
    expect(readBankSms('تم تنفيذ تحويل لحظي من بطاقتكم رقم xxx1111 بمبلغ 800 جم إلى احمد ع** رقم مرجعي 100000000004 يوم 06-12-2026 الساعه 15:23 للمزيد اتصل ب 19888'))
      .toMatchObject({ bank: 'bm', type: 'withdraw', amount: 800, instant: true });
    expect(readBankSms('تم إضافة تحويل لحظي الي بطاقة رقم xxx1111 بمبلغ 145 جم من سارة علي رقم مرجعي 100000000005 يوم 12-12-2026 الساعه 09:55 للمزيد اتصل علي 19888'))
      .toMatchObject({ bank: 'bm', type: 'deposit', amount: 145 });
    expect(readBankSms('Thank you for using BM card ****1111 now Debited by EGP 144.80 at FAWRY-BILL on 12/12 ,available now EGP 0.64 for more info call 19888'))
      .toEqual({ bank: 'bm', type: 'withdraw', amount: 144.8, instant: false, party: 'FAWRY-BILL', balance: 0.64 });
    expect(readBankSms('عميلنا العزيز، تم خصم مبلغ 571.44 جم من بطاقتكم رقم xxx1111 لإتمام عملية شراء لحظي لدى Mobile Recharge في تاريخ 13-10-2026 برقم مرجعي 100000000006 للمزيد، برجاء الاتصال ب 19888'))
      .toMatchObject({ bank: 'bm', type: 'withdraw', amount: 571.44, instant: false, party: 'Mobile Recharge' });
  });

  it('CIB: a transfer out and the salary', () => {
    expect(readBankSms('يرجى العلم انه تم تنفيذ تحويل لحظي بمبلغ 1810.00 جم من حسابك المنتهي بـ ********1111 برقم مرجعي 1a2b3c4d بتاريخ 05-11-2026 12:41 للمزيد، برجاء الاتصال بـ 19666'))
      .toEqual({ bank: 'cib', type: 'withdraw', amount: 1810, instant: true, ref: '1a2b3c4d' });
    expect(readBankSms('عميلنا العزيز لقد تم تحويل مبلغ EGP7,000.00 على حسابكم لدينا من جهة العمل'))
      .toEqual({ bank: 'cib', type: 'deposit', amount: 7000, instant: false });
  });

  it('reads nothing from a refusal, an advert or a wording it does not know', () => {
    expect(readBankSms('تم رفض المعاملة على بطاقتك المنتهية بـ **1111 من GOOGLE TEMPORARY HOLD بقيمة EGP 0.00 نظرا لإيقاف البطاقة. للتفاصيل اتصل بـ19666')).toBeNull();
    expect(readBankSms('عميل CIB العزيز، احصل على عائد 40% مقدمًا من أول يوم', 'CIB')).toBeNull();
    expect(readBankSms('تم سحب مبلغ 200 من ماكينة الصراف 19623')).toBeNull();
    expect(readBankSms('تم تنفيذ تحويل لحظي من حسابكم بمبلغ 10 جم')).toBeNull();
  });
});
