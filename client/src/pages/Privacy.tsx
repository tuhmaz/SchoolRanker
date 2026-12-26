import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export default function Privacy() {
  return (
    <div className="space-y-6" dir="rtl">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground">سياسة الخصوصية وحماية البيانات لنظام خدمتك</h1>
        <p className="text-muted-foreground">
          نلتزم في "خدمتك" بحماية خصوصية المدارس والمعلمين والطلبة. توضح هذه السياسة كيفية تعاملنا مع البيانات عند استخدام المنصة.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>معلومات عامة عن الخدمة</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-muted-foreground leading-relaxed">
          <p>
            "خدمتك" هو نظام إلكتروني مجاني لإدارة السجلات المدرسية، يمكن استخدامه دون حساب، أو بحساب اختياري يحفظ السجلات للعودة إليها من أي جهاز.
          </p>
          <p>
            دون حساب، تبقى بيانات الطلبة محفوظة في متصفحك. ومع الحساب، نحفظ في قاعدة بيانات الموقع اسم المستخدم والاسم والمدرسة والسجلات التي تحفظها من لوحة التحكم.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>البيانات التي نتعامل معها</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-muted-foreground leading-relaxed">
          <p>
            عند استخدام أدواتنا، قد تقوم برفع ملفات Excel تحتوي على بيانات الطلبة والصفوف. يقرأ المتصفح هذه الملفات على جهازك، ولا يُرفع ملف أجيال نفسه إلى الخادم.
          </p>
          <p>
            عند إنشاء دفتر أو شهادة، تُرسل البيانات اللازمة إلى خادمنا لإنشاء ملف Excel. يُحذف الملف من الخادم بعد تنزيله، أو خلال 35 دقيقة تقريباً إذا لم يُنزَّل.
          </p>
          <p>
            لا نطلب بيانات تواصل عند إنشاء الحساب، ولا تُعرض الإعلانات في الصفحات التي تتضمن بيانات الطلبة.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>ملفات تعريف الارتباط وأدوات القياس</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-muted-foreground leading-relaxed">
          <p>
            نستخدم ملفات تعريف الارتباط الضرورية لضمان عمل المنصة بشكل صحيح. بالإضافة إلى ذلك، قد نستعمل خدمات Google مثل AdSense وGoogle Analytics لتوفير تجربة محسنة.
          </p>
          <p>
            تعرض Google نافذة موافقة على ملفات تعريف الارتباط (Funding Choices) امتثالاً للوائح حماية الخصوصية. يمكنك إدارة تفضيلاتك مباشرةً من تلك النافذة أو من إعدادات المتصفح.
          </p>
          <p>
            لا نسمح بالنشاط الإعلاني المخصص للطلاب القصر، ونلتزم بسياسات Google والأنظمة المحلية في هذا الشأن.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>أمن المعلومات</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-muted-foreground leading-relaxed">
          <p>
            نعتمد أفضل الممارسات لتأمين البيانات أثناء نقلها ومعالجتها، ويُنصح المستخدمون بحماية أجهزتهم بكلمات مرور وتشفير ملفاتهم الحساسة عند الحاجة.
          </p>
          <p>
            عند استخدام مزايا التصدير أو الطباعة، تكون السيطرة الكاملة على مكان حفظ الملفات ومشاركتها بيد المستخدم.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>حقوق المستخدمين وخياراتهم</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-muted-foreground leading-relaxed">
          <p>
            يمكنك حذف البيانات المحفوظة في متصفحك بمسح بيانات الموقع من إعدادات المتصفح، وحذف السجلات المحفوظة في حسابك من صفحة إدارة السجلات في لوحة التحكم.
          </p>
          <p>
            إذا كانت لديك استفسارات إضافية حول الخصوصية أو ترغب في تقديم طلب رسمي بخصوص البيانات، يمكنك التواصل معنا عبر البريد الإلكتروني: <a href="mailto:support@khadmatak.com" className="text-primary underline">support@khadmatak.com</a>.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>تحديثات السياسة</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-muted-foreground leading-relaxed">
          <p>
            قد نقوم بتحديث هذه السياسة من وقت لآخر لمواكبة المتطلبات القانونية أو التطويرات التقنية. سيتم نشر تاريخ آخر تحديث في أعلى هذه الصفحة، ويُعد استمرارك في استخدام المنصة موافقةً على السياسة المحدثة.
          </p>
        </CardContent>
      </Card>

      <Separator />

      <footer className="text-sm text-muted-foreground text-center">
        <p>آخر تحديث: 26 ديسمبر 2026</p>
        <p>للاستفسارات العاجلة، يرجى التواصل عبر واتساب: <a href="https://wa.me/962700000000" target="_blank" rel="noopener noreferrer" className="text-primary underline">+962 7000 00000</a></p>
      </footer>
    </div>
  );
}
