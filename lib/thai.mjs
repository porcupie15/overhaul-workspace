// Interface copy only. Stored part identifiers, user content and API enum values remain unchanged.
const pairs=`
Clear search project or machine|ล้างคำค้นโครงการหรือเครื่องจักร
Clear search parts|ล้างคำค้นอะไหล่
Choose another engineer for shift handover.|กรุณาเลือกวิศวกรคนอื่นเพื่อส่งมอบงานกะ
Help & workflow|คู่มือและขั้นตอนงาน
Open interactive guide|เปิดคู่มือแบบโต้ตอบ
CF-01 / CF-02 · Choose your next step|CF-01 / CF-02 · เลือกขั้นตอนถัดไป
Enable guided workflow and closeout checks|เปิดขั้นตอนงานและการตรวจปิดโครงการ
Guided workflow is not enabled|ยังไม่ได้เปิดขั้นตอนงาน
Enable guided workflow|เปิดขั้นตอนงาน
Ask the team lead to enable guided workflow for this project.|ให้หัวหน้าทีมเปิดขั้นตอนงานสำหรับโครงการนี้
Once enabled, the workflow cannot be disabled. Resolve open work or approve permitted carryover before finishing the project.|เมื่อเปิดแล้วจะปิดขั้นตอนงานไม่ได้ ต้องแก้งานค้างหรืออนุมัติงานยกไปทำต่อที่อนุญาต ก่อนปิดโครงการ

Work and handover steps (CF-01 / CF-02)|ขั้นตอนทำงานและส่งมอบ (CF-01 / CF-02)
CF-01 · Record work and resolve blockers|CF-01 · บันทึกงานและแก้สิ่งที่ติดขัด
CF-02 · Handover, closeout and reporting|CF-02 · ส่งต่องาน ปิดโครงการ และรายงาน
Engineer: confirm the machine and order position, then save actual work.|Engineer: ยืนยันเครื่องและตำแหน่งสั่งซื้อ แล้วบันทึกผลจริง
Engineer: decide whether the work is complete.|Engineer: ประเมินว่างานเสร็จหรือยัง
Team Lead: review the saved installation result and any variance.|Team Lead: ตรวจผลติดตั้งที่บันทึกและจำนวนที่ต่างจากแผน
Engineer: decide whether work can continue safely under the service procedure.|Engineer: ประเมินว่าทำงานต่อได้อย่างปลอดภัยตามขั้นตอนบริการหรือไม่
Engineer: record the blocker and link its source part.|Engineer: บันทึกสิ่งที่ติดขัดและเชื่อมรายการอะไหล่ต้นทาง
Team Lead: review the issue, impact and supporting information.|Team Lead: ตรวจปัญหา ผลกระทบ และข้อมูลประกอบ
Team Lead: decide whether customer delivery is needed or assign internal follow-up.|Team Lead: ตัดสินใจว่าต้องให้ลูกค้าส่งอะไหล่หรือมอบหมายงานติดตามภายใน
Team Lead: publish the reviewed delivery request separately from internal approval.|Team Lead: เผยแพร่คำขอส่งมอบที่ทวนแล้ว แยกจากการอนุมัติภายใน
Customer: record the delivered quantity; this does not confirm installation.|Customer: บันทึกจำนวนส่งมอบ ซึ่งยังไม่ยืนยันการติดตั้ง
Engineer: check the delivered parts and resume work, then record the installation result.|Engineer: ตรวจอะไหล่ที่ส่งมอบ กลับไปทำงาน และบันทึกผลติดตั้ง
Engineer: review unfinished work when changing shift or preparing closeout.|Engineer: ทบทวนงานค้างเมื่อเปลี่ยนกะหรือเตรียมปิดโครงการ
Team: decide whether the shift or responsible engineer must change.|ทีม: ประเมินว่าต้องเปลี่ยนกะหรือวิศวกรผู้รับผิดชอบหรือไม่
Engineer: send instructions; the named recipient reviews and accepts the handover.|Engineer: ส่งคำแนะนำ ผู้รับที่ระบุทบทวนและยืนยันรับช่วงงาน
Team Lead: review open parts, linked issues, pending device saves and handovers.|Team Lead: ตรวจรายการอะไหล่ ปัญหา รายการบนอุปกรณ์รอซิงก์ และการส่งช่วงงานที่ยังค้าง
Team Lead: decide whether the visit is ready to close.|Team Lead: ประเมินว่าพร้อมปิดรอบงานหรือไม่
Responsible person: resolve each rejected item or record permitted carryover.|ผู้รับผิดชอบ: แก้รายการที่ไม่ผ่าน หรือบันทึกงานยกไปทำต่อที่อนุญาต
Team Lead: confirm the project rules and finish the visit after the checks pass.|Team Lead: ยืนยันข้อกำหนดโครงการและปิดรอบงานหลังผ่านการตรวจ
Team Lead: check the report cutoff, shared text and photos before sharing the report.|Team Lead: ตรวจวันตัดยอด ข้อความ และรูปที่แชร์ ก่อนส่งรายงาน
Customer: open the final report and review the final status and permitted carryover.|Customer: เปิดรายงานส่งมอบและตรวจสถานะสุดท้ายกับงานที่อนุญาตให้ยกไปทำต่อ
These steps support the service procedure. Project rules and acceptance still require the responsible team to confirm them.|ขั้นตอนนี้ช่วยประกอบการทำงานตามวิธีบริการ ทีมผู้รับผิดชอบยังต้องยืนยันข้อกำหนดโครงการและการตรวจรับ

Next recipient|ผู้รับงานถัดไป
Refresh the action queue to try again.|โหลดรายการงานใหม่เพื่อลองอีกครั้ง
Your entries are still in the form. Check the message and try again.|ข้อมูลที่กรอกยังอยู่ในฟอร์ม ตรวจข้อความแล้วลองอีกครั้ง
Enter 0 if no parts were installed. Leave the quantity blank if you have not checked it yet.|กรอก 0 เมื่อไม่ได้ติดตั้งอะไหล่ หากยังไม่ได้ตรวจให้เว้นช่องจำนวนไว้
How to use project updates|วิธีใช้หน้าความคืบหน้าโครงการ
Team lead work guide|คู่มือการทำงานของหัวหน้าทีม
Engineer work guide|คู่มือการทำงานของวิศวกร
Next action for this part|ขั้นตอนถัดไปของอะไหล่รายการนี้
Responsible now|ผู้รับผิดชอบตอนนี้
Open delivery entry|เปิดฟอร์มบันทึกยอดส่งมอบ
Review linked issue|ตรวจปัญหาที่เชื่อมกับรายการ
Open work routing|เปิดตัวเลือกส่งต่องาน
Open shift handover|เปิดรายการส่งต่องานข้ามกะ
Open issue feedback|เปิดคำขอข้อมูลเพิ่ม
Open replacement entry|เปิดฟอร์มบันทึกผลอะไหล่
Record how many parts arrived. The engineer will confirm how many were installed.|บันทึกจำนวนอะไหล่ที่ส่งมาถึง วิศวกรจะยืนยันจำนวนที่ติดตั้งจริง
Review the issue and decide whether to approve it or request more information.|ตรวจรายละเอียดปัญหา แล้วเลือกอนุมัติหรือขอข้อมูลเพิ่ม
Review the blocker and choose who should take the next action.|ตรวจสาเหตุที่งานติดขัด แล้วเลือกผู้รับผิดชอบขั้นตอนถัดไป
Review the current result before accepting the shift handover.|ตรวจผลล่าสุดก่อนรับงานต่อจากกะก่อน
Read the feedback and update the issue for the team lead.|อ่านคำขอข้อมูลเพิ่ม แล้วแก้ไขรายละเอียดปัญหาให้หัวหน้าทีมตรวจ
Check the delivered parts and record how many were installed.|ตรวจอะไหล่ที่ส่งมาถึง แล้วบันทึกจำนวนที่ติดตั้งจริง
Check the recorded installation quantity and any difference from the plan.|ตรวจจำนวนที่บันทึกว่าติดตั้งแล้วและส่วนต่างจากแผน
Record the number installed and the current work status.|บันทึกจำนวนที่ติดตั้งจริงและสถานะงานล่าสุด
Loading the action queue…|กำลังโหลดรายการงาน…
No requests match this view. Open the report to check progress.|ไม่พบคำขอในมุมมองนี้ เปิดรายงานเพื่อดูความคืบหน้าได้
No tasks match this view. Clear a filter or open the checklist.|ไม่พบงานในมุมมองนี้ ลองล้างตัวกรองหรือเปิดรายการตรวจสอบ
The selected part is waiting for the person shown in its details.|รายการนี้รอผู้รับผิดชอบที่ระบุในรายละเอียดดำเนินการ
This part has no pending action.|อะไหล่รายการนี้ไม่มีงานที่รอดำเนินการ
Open the report to see progress through its cutoff date.|เปิดรายงานเพื่อดูความคืบหน้าถึงวันตัดยอด
Use My requests to find delivery requests that need a response.|เลือกคำขอของฉันเพื่อดูรายการส่งมอบที่รอการตอบกลับ
Record deliveries when requested. The engineer records the installation result.|เมื่อได้รับคำขอ ให้บันทึกยอดส่งมอบ ส่วนวิศวกรจะบันทึกจำนวนที่ติดตั้งจริง
Check My actions for blocked work or results that need verification.|เลือกงานของฉันเพื่อดูงานที่ติดขัดหรือผลที่ต้องตรวจสอบ
Open Issue approvals to request more information or approve an issue. Publishing a customer summary is a separate choice.|เปิดคิวตรวจปัญหาเพื่อขอข้อมูลเพิ่มหรืออนุมัติ การเผยแพร่สรุปให้ลูกค้าเป็นอีกขั้นตอนหนึ่ง
Check the report before sharing it with the customer.|ตรวจรายงานก่อนส่งให้ลูกค้า
Choose My actions and open a part assigned to you or your engineering team.|เลือกงานของฉัน แล้วเปิดรายการที่มอบหมายให้คุณหรือทีมวิศวกร
Record the installation result. If work is blocked, report an issue for the team lead.|บันทึกผลการติดตั้ง ถ้างานติดขัดให้แจ้งปัญหาเพื่อให้หัวหน้าทีมตรวจ
When you receive a shift handover, open the part and accept it.|เมื่อได้รับงานส่งต่อข้ามกะ ให้เปิดรายการอะไหล่และกดรับงาน
Open customer overview|เปิดภาพรวมสำหรับลูกค้า
Open issue approvals|เปิดคิวตรวจปัญหา
Review project report|ตรวจรายงานโครงการ
Open parts issues|เปิดรายการปัญหาอะไหล่
Installed quantity|จำนวนที่ติดตั้งจริง
Delivered quantity|จำนวนที่ส่งมอบ
Quantity delivered now|จำนวนที่ส่งมอบครั้งนี้
Discard unsaved changes in this form?|ละทิ้งข้อมูลที่ยังไม่ได้บันทึกในฟอร์มนี้หรือไม่
Save replacement result|บันทึกผลอะไหล่
Publish the approved summary to the customer|เผยแพร่สรุปที่อนุมัติแล้วให้ลูกค้า
Issue review decision|ผลการตรวจปัญหา
Approve internally|อนุมัติภายใน
Request more information|ขอข้อมูลเพิ่ม
Review: your device values are shown with the latest server version. Check them before saving the replacement result.|ตรวจสอบข้อมูลที่บันทึกในอุปกรณ์เทียบกับข้อมูลล่าสุดในระบบก่อนบันทึกผลอะไหล่
Review your device changes against the latest saved record. Save the replacement result to reapply them with the latest version.|ตรวจสอบข้อมูลบนอุปกรณ์เทียบกับรายการล่าสุด แล้วบันทึกผลอะไหล่อีกครั้งเพื่อนำข้อมูลไปใช้กับเวอร์ชันล่าสุด
Finish this local project and make the handover report available?|ปิดโครงการฝึกหัดนี้และเปิดให้ดูรายงานส่งมอบหรือไม่
Record work|บันทึกผลอะไหล่
Triage blocker|ตรวจงานที่ติดขัด
Resolve assigned work|จัดการงานที่ได้รับมอบหมาย
Review issue|ตรวจปัญหา
Revise issue|เพิ่มข้อมูลปัญหา
Verify replacement|ตรวจยอดติดตั้ง
Await delivery|รอส่งมอบอะไหล่
Confirm delivered parts|ตรวจอะไหล่ที่ส่งมาถึง
Accept shift handover|รับงานต่อจากกะก่อน
Verified record|ตรวจผลแล้ว
Approved carryover|อนุมัติให้ติดตามต่อ
Shared update|ข้อมูลที่แชร์แล้ว
Critical issue open|มีปัญหาระดับวิกฤตที่ยังไม่ปิด
Shared delivery requests and handover|คำขอส่งมอบและข้อมูลส่งต่องานที่แชร์แล้ว
Review open work, handoffs and replacement records across the project.|ตรวจงานค้าง งานส่งต่อ และผลการติดตั้งของโครงการ
Refresh actions|โหลดรายการงานใหม่
Checklist records|รายการตรวจสอบอะไหล่
Accounted for|บันทึกผลครบแล้ว
Open before closeout|งานค้างก่อนปิดโครงการ
My requests|คำขอของฉัน
My actions|งานของฉัน
Queue|รายการงาน
Open work|งานค้าง
All shared updates|ข้อมูลที่แชร์ทั้งหมด
All checklist records|รายการตรวจสอบทั้งหมด
Carryover|งานที่ติดตามต่อ
Browse matching parts|เรียกดูอะไหล่ที่พบ
Back to queue|กลับไปรายการงาน
Previous part|อะไหล่ก่อนหน้า
Next part|อะไหล่ถัดไป
No customer actions in this view.|ไม่มีงานของลูกค้าในมุมมองนี้
No records match these filters.|ไม่พบรายการตามตัวกรองนี้
Projects in selected period|โครงการในช่วงที่เลือก
Projects past their end date|โครงการที่เลยวันสิ้นสุด
Tasks finished|งานที่ทำเสร็จแล้ว
Urgent issues still open|ปัญหาเร่งด่วนที่ยังไม่จบ
Projects with every task finished|โครงการที่งานทุกอย่างเสร็จแล้ว
Parts waiting for work to continue|รายการอะไหล่ที่งานยังติดขัด
Part records marked Blocked|รายการที่มีสถานะงานติดขัด
Tasks past their planned end date|งานที่เลยวันเสร็จตามแผน
Unfinished tasks that need follow-up|งานยังไม่เสร็จที่ต้องติดตาม
Monthly project results|ผลโครงการรายเดือน
Grouped by planned end month. The line shows all projects due, including projects still open. Finish rate uses finished projects with a recorded finish date.|จัดกลุ่มตามเดือนที่วางแผนให้เสร็จ เส้นแสดงจำนวนโครงการที่ครบกำหนดรวมงานที่ยังเปิด อัตราเสร็จตรงเวลาใช้โครงการที่เสร็จและมีวันที่เสร็จบันทึกไว้
View monthly numbers|ดูตัวเลขรายเดือน
Monthly project results chart|กราฟผลโครงการรายเดือน
Projects due|โครงการที่ครบกำหนด
Projects finished|โครงการที่เสร็จแล้ว
A project counts as finished when Team Lead selects Finish project.|นับว่าโครงการเสร็จเมื่อหัวหน้าทีมกดปิดโครงการ
Projects grouped by planned end month|โครงการตามเดือนที่กำหนดเสร็จ
Projects that need a closer look|โครงการที่ควรตรวจรายละเอียด
Project status|สถานะโครงการ
Parts marked Done|รายการอะไหล่ที่บันทึกว่าเสร็จ
Issues still open|ปัญหาที่ยังไม่จบ
Parts still to install|จำนวนที่ยังต้องติดตั้ง
View sites|ดูไซต์ที่เกี่ยวข้อง
Sites for this figure|ไซต์ที่เกี่ยวข้องกับตัวเลขนี้
No sites match this figure.|ไม่มีไซต์ที่ตรงกับตัวเลขนี้
Outstanding|จำนวนค้าง
Quick edit replacement|บันทึกผลอะไหล่ในหน้านี้
Hide quick edit|ปิดฟอร์มบันทึกผล
View part|ดูรายละเอียดอะไหล่
Open full part record|เปิดข้อมูลอะไหล่ฉบับเต็ม
Open linked issue|เปิดปัญหาที่เชื่อมกับรายการ
Loading replacement…|กำลังโหลดผลการติดตั้ง…
Save delivery|บันทึกยอดส่งมอบ
Route this work|ส่งต่องานนี้
Choose an action|เลือกวิธีดำเนินการ
Send shift handover|ส่งต่องานข้ามกะ
Assign internal follow-up|มอบหมายให้ทีมติดตาม
Share delivery request|ส่งคำขอส่งมอบให้ลูกค้า
Approve carryover|อนุมัติให้ติดตามต่อ
Active engineer account|บัญชีวิศวกรที่ใช้งานอยู่
Requested quantity|จำนวนที่ขอให้ส่ง
Customer-facing instruction|สิ่งที่ขอให้ลูกค้าดำเนินการ
Follow-up due date|วันครบกำหนดติดตาม
Internal next action|ขั้นตอนถัดไปภายในทีม
Project rules permit carryover|โครงการอนุญาตให้ติดตามงานต่อหลังส่งมอบ
Save handoff|บันทึกการส่งต่องาน
Project closeout|ปิดโครงการ
Browse open issues|เปิดปัญหาค้าง
View handover report|เปิดรายงานส่งมอบ
Replacement saved on this device. The next page is unavailable.|บันทึกผลอะไหล่ไว้ในอุปกรณ์แล้ว แต่ยังเปิดหน้าถัดไปไม่ได้
Replacement saved on this device. Shared totals update after sync.|บันทึกผลอะไหล่ไว้ในอุปกรณ์แล้ว ยอดในระบบจะอัปเดตเมื่อซิงก์สำเร็จ
Service team|ทีมบริการ
Material, description, order no. or position…|รหัสอะไหล่ รายละเอียด เลขที่หรือลำดับใบสั่งซื้อ…
Quantities|จำนวนอะไหล่
Owner / modified|ผู้บันทึก / วันที่แก้ไข
Open checklist part|เปิดรายการอะไหล่ในเช็กลิสต์
Review submission|ตรวจรายการที่ส่งมา
This submission is no longer pending. The approval queue was refreshed.|รายการนี้ไม่ได้รออนุมัติแล้ว ระบบอัปเดตคิวอนุมัติเรียบร้อย
Open daily progress report|เปิดรายงานความคืบหน้ารายวัน
Review open work|ทบทวนงานที่ยังต้องดำเนินการ
Finish this project and make the handover report available?|ปิดโครงการนี้และเปิดรายงานส่งมอบหรือไม่?

Send report to customer|ส่งรายงานให้ลูกค้า
Preparing customer PDF…|กำลังเตรียม PDF ฉบับลูกค้า…
Customer PDF is ready|PDF ฉบับลูกค้าพร้อมแล้ว
Choose email app|เลือกแอปอีเมล
Download PDF|ดาวน์โหลด PDF
Open Gmail|เปิด Gmail
Open Outlook on the web|เปิด Outlook บนเว็บ
Share with customer|แชร์กับลูกค้า
Customer email address|อีเมลลูกค้า
Open customer copy|เปิดรายงานฉบับลูกค้า
Email customer report|ส่งรายงานทางอีเมลให้ลูกค้า
Download email draft|ดาวน์โหลดอีเมลฉบับร่าง
Email draft downloaded with the customer report attached.|ดาวน์โหลดอีเมลฉบับร่างพร้อมรายงานลูกค้าแล้ว
Search engineer names|ค้นหาชื่อวิศวกร
Type any letter in a name|พิมพ์ตัวอักษรใดก็ได้ในชื่อ
Try again|ลองอีกครั้ง
No issues match these filters|ไม่พบปัญหาที่ตรงกับตัวกรอง
Change the status or priority filter to see more issues.|เปลี่ยนตัวกรองสถานะหรือระดับความสำคัญเพื่อดูรายการเพิ่มเติม
Technology|เทคโนโลยี
Model|รุ่น
Through date|ถึงวันที่
Daily progress report (Cumulative from project start)|รายงานความคืบหน้ารายวัน (สะสมจากวันเริ่มโครงการ)
Conversation|การสนทนา
Comment type|ประเภทความคิดเห็น
Krones comment|ความคิดเห็นจาก Krones
Customer comment|ความคิดเห็นจากลูกค้า
Private Krones note|บันทึกภายใน Krones
Save comment|บันทึกความคิดเห็น
Includes every task and the saved progress, conversation and photos through the selected date.|รวมทุกงานและความคืบหน้า การสนทนา และภาพถ่ายที่บันทึกถึงวันที่เลือก
Menu|เมนู
Previous|ก่อนหน้า
Next|ถัดไป
Daily progress report|รายงานความคืบหน้ารายวัน
Uses the current plan, saved progress through the selected date and comments for that day.|ใช้แผนปัจจุบัน ความคืบหน้าที่บันทึกถึงวันที่เลือก และความคิดเห็นของวันนั้น
Daily reports are available from the project start date.|ออกรายงานรายวันได้ตั้งแต่วันเริ่มโครงการ
Compare ordered and replaced quantities by service year.|เปรียบเทียบจำนวนที่สั่งซื้อและจำนวนที่เปลี่ยนตามปีที่เข้าบริการ
Overhaul and sales .xlsx exports · ordered checklist plus complete parts catalogue|ไฟล์ .xlsx จากรายการโอเวอร์ฮอลและรายการขาย · เช็กลิสต์อะไหล่ที่สั่งซื้อและแค็ตตาล็อกครบถ้วน
Material number, part name or category|เลขอะไหล่ ชื่ออะไหล่ หรือหมวดหมู่
Find a part|ค้นหาอะไหล่
Compare parts by service year. Each cell shows the visit and any recorded replacements.|เปรียบเทียบอะไหล่ตามปีที่เข้าบริการ แต่ละช่องแสดงรอบงานและจำนวนที่บันทึกว่าเปลี่ยน
No matching records. Try another year, category or part search.|ไม่พบรายการ ลองเปลี่ยนปี หมวดหมู่ หรือคำค้นหา
Catalogue entry|รายการในแค็ตตาล็อก
No order number|ไม่มีเลขใบสั่งซื้อ
No replacement record|ไม่มีบันทึกการเปลี่ยน
Timeline events|เหตุการณ์ในไทม์ไลน์
Tasks|งาน
Comments|ความคิดเห็น
No events in this view.|ไม่มีเหตุการณ์ในมุมมองนี้
Project parts issues|ปัญหาอะไหล่ในโครงการ
Project parts recommendations|อะไหล่แนะนำในโครงการ
Jump to parts issues|ไปที่ปัญหาอะไหล่
Jump to recommendations|ไปที่อะไหล่แนะนำ
Project task dashboard|แดชบอร์ดงานโครงการ
Planned|ตามแผน
Schedule gap|ผลต่างจากแผน
Tasks complete|งานที่เสร็จแล้ว
Progress by machine|ความคืบหน้าแยกตามเครื่องจักร
Task status|สถานะงาน
All tasks|งานทั้งหมด
Behind plan|ช้ากว่าแผน
Remaining|งานคงเหลือ
Completed|เสร็จแล้ว
No tasks match this filter.|ไม่มีงานตรงกับตัวกรองนี้
Meeting visibility|การเปิดเผยข้อมูลการประชุม
Load service record|นำเข้าบันทึกงาน
Select saved service record|เลือกไฟล์บันทึกงาน
Loading service record…|กำลังนำเข้าบันทึกงาน…
Service records imported into a separate project.|นำเข้าบันทึกงานเป็นโครงการแยกแล้ว

Delete meeting|ลบการประชุม
Meeting deleted.|ลบการประชุมแล้ว
Delete this meeting? Its earlier states remain in verified historical reports.|ต้องการลบการประชุมนี้หรือไม่? สถานะก่อนลบยังอยู่ในรายงานประวัติที่ยืนยันได้

Confirm deletion|ยืนยันการลบ
Type the name to confirm|พิมพ์ชื่อเพื่อยืนยัน
Delete timeline comment|ลบคอมเมนต์ไทม์ไลน์
Delete this timeline comment? Its earlier states remain in verified historical reports.|ต้องการลบคอมเมนต์ไทม์ไลน์นี้หรือไม่? สถานะก่อนลบยังอยู่ในรายงานประวัติที่ยืนยันได้
Delete this company access? Its users will lose access.|ต้องการลบสิทธิ์ของบริษัทนี้หรือไม่? ผู้ใช้ของบริษัทนี้จะไม่สามารถเข้าถึงข้อมูลได้
Delete this engineer access? Past work history stays unchanged.|ต้องการลบสิทธิ์วิศวกรนี้หรือไม่? ประวัติงานเดิมจะยังคงอยู่
Permanently delete this project and all its records? This cannot be restored from Recently deleted.|ต้องการลบโครงการนี้และข้อมูลทั้งหมดอย่างถาวรหรือไม่? จะไม่สามารถกู้คืนจากรายการที่ลบล่าสุดได้

Machine type|ประเภทเครื่อง
Manage machine type choices|จัดการตัวเลือกประเภทเครื่อง
Type choice|ตัวเลือกประเภท
Type name|ชื่อประเภท
Add machine type|เพิ่มประเภทเครื่อง
Enabled for new assignments|เปิดใช้กับการกำหนดประเภทใหม่
Save type choice|บันทึกตัวเลือกประเภท
Unassigned|ยังไม่ระบุ
Delete issue|ลบปัญหาอะไหล่
Deleted issues|ปัญหาอะไหล่ที่ลบแล้ว
Close deleted issues|ปิดรายการที่ลบ
Restore issue|กู้คืนปัญหาอะไหล่
Report period|ช่วงเวลารายงาน
Report scope|ขอบเขตรายงาน
Whole project — latest saved state|ทั้งโครงการ — สถานะล่าสุดที่บันทึก
Historical day|สถานะย้อนหลังรายวัน
Historical date range|ช่วงวันที่ย้อนหลัง
Report date|วันที่รายงาน
From date|ตั้งแต่วันที่
To date|ถึงวันที่
Verified historical state|สถานะย้อนหลังที่ยืนยันได้
Create report|สร้างรายงาน

Loading checklist…|กำลังโหลดรายการตรวจสอบ…
Showing|แสดง
ordered parts ·|รายการอะไหล่ที่สั่งซื้อ ·
total|ทั้งหมด
Offline Save supports existing checklist parts. The part must already be loaded on this device. Dashboard totals update after device saves sync. Pending values are a device preview until synced. Photos, new parts, issues, notes and administration need a connection. Keep this tab open for automatic sync.|บันทึกออฟไลน์ได้เฉพาะอะไหล่ที่โหลดบนอุปกรณ์นี้แล้ว ยอดรวมหน้าแดชบอร์ดจะอัปเดตหลังซิงค์ข้อมูล ข้อมูลที่รอซิงค์เป็นข้อมูลบนอุปกรณ์นี้เท่านั้น รูปภาพ การเพิ่มรายการ ปัญหา บันทึก และงานผู้ดูแลต้องเชื่อมต่อ เปิดแท็บนี้ไว้เพื่อซิงค์อัตโนมัติ
Load more matching parts|โหลดอะไหล่ที่ตรงกันเพิ่มเติม
Open replacement checklist|เปิดรายการตรวจสอบการเปลี่ยนอะไหล่
Replacement actions|งานเปลี่ยนอะไหล่ที่ต้องดำเนินการ
Search site name|ค้นหาชื่อไซต์
No sites match your search.|ไม่พบไซต์ที่ตรงกับคำค้นหา
Back to part|กลับไปยังรายการอะไหล่
Additional explanation|คำอธิบายเพิ่มเติม
Add or edit required explanation|เพิ่มหรือแก้ไขคำอธิบายที่จำเป็น
Visible to customers|แสดงให้ลูกค้าเห็น
Save timeline comment|บันทึกความคิดเห็นบนไทม์ไลน์
Deleted photos|รูปภาพที่ถูกลบ
Open machine tasks|เปิดงานของเครื่องจักร
Part name or number|ชื่ออะไหล่หรือหมายเลขอะไหล่
Required replacement explanation|คำอธิบายจำนวนที่เปลี่ยนไม่ตรงแผนที่จำเป็น
Record the work and result. Only comments marked for sharing appear for customers.|บันทึกงานและผลลัพธ์ ลูกค้าเห็นเฉพาะความคิดเห็นที่เลือกแชร์
Chronological project events|เหตุการณ์โครงการเรียงตามเวลา
SKU, ramp up, production or a project milestone|SKU การเพิ่มกำลังผลิต การผลิต หรือเหตุการณ์สำคัญของโครงการ
Timeline|ไทม์ไลน์
Add timeline comment|เพิ่มความคิดเห็นบนไทม์ไลน์
Edit timeline comment|แก้ไขความคิดเห็นบนไทม์ไลน์
Timeline date and time|วันและเวลาบนไทม์ไลน์
Timeline comment|ความคิดเห็นบนไทม์ไลน์
Delete photo|ลบรูปภาพ
Restore photo|คืนค่ารูปภาพ
Share work comment with customer|แชร์ความคิดเห็นเกี่ยวกับงานกับลูกค้า
Search all imported rows, including parts without an order number.|ค้นหาทุกรายการที่นำเข้า รวมถึงอะไหล่ที่ไม่มีเลขที่ใบสั่งซื้อ
Search all project machines, including parts without an order number.|ค้นหาเครื่องจักรทั้งหมดในโครงการ รวมถึงอะไหล่ที่ไม่มีเลขที่ใบสั่งซื้อ
Delete task|ลบงาน
Daily task checklist|รายการตรวจสอบงานประจำวัน
Search any letters or numbers|ค้นหาด้วยตัวอักษรหรือตัวเลข
Choose daily photos|เลือกรูปภาพประจำวัน
Machine task progress|ความคืบหน้างานของแต่ละเครื่องจักร
Task plan and actual progress|แผนงานและความคืบหน้าจริง
General machine notes|บันทึกทั่วไปของเครื่องจักร
Original imports and parts catalogue|ไฟล์นำเข้าต้นฉบับและแค็ตตาล็อกอะไหล่
Store complete machine exports. Ordered parts appear in the checklist; all parts remain searchable for recommendations.|เก็บข้อมูลเครื่องจักรจากไฟล์ครบทั้งหมด รายการตรวจสอบแสดงเฉพาะอะไหล่ที่สั่ง และค้นหาอะไหล่ทั้งหมดเพื่อแนะนำลูกค้าได้
Note and Meeting|บันทึกและการประชุม
Note and Meeting views|มุมมองบันทึกและการประชุม
Notes|บันทึกงาน
Meetings|การประชุม
Add meeting|เพิ่มการประชุม
Edit meeting|แก้ไขการประชุม
Report date|วันที่รายงาน
Task plan|แผนงาน
Add task|เพิ่มงาน
Task name|ชื่องาน
Planned start|วันเริ่มตามแผน
Planned days|จำนวนวันตามแผน
Save plan|บันทึกแผน
Edit task plan|แก้ไขแผนงาน
Actual progress %|ความคืบหน้าจริง %
Record progress|บันทึกความคืบหน้า
Issue comments|ข้อคิดเห็นและปัญหา
Internal comment|ข้อคิดเห็นภายใน
External comment|ข้อคิดเห็นสำหรับลูกค้า
Save daily comments|บันทึกข้อคิดเห็นรายวัน
Spare parts recommendations|คำแนะนำอะไหล่
Search all imported parts|ค้นหาอะไหล่ทั้งหมดที่นำเข้า
Material or description — includes unordered parts|รหัสหรือคำอธิบาย รวมอะไหล่ที่ยังไม่ได้สั่ง
Recommended quantity|จำนวนที่แนะนำ
Recommendation reason|เหตุผลที่แนะนำ
Recommend to customer|แนะนำให้ลูกค้า
Customer status|สถานะของลูกค้า
Requested|ร้องขอ
Ordered|สั่งซื้อแล้ว
Delivered|ส่งมอบแล้ว
Daily photos|ภาพถ่ายประจำวัน
Add photos|เพิ่มรูปภาพ
Share with customer|แชร์ให้ลูกค้า
Delete empty site|ลบสถานที่ว่าง
Deleted sites|สถานที่ที่ลบแล้ว
Restore site|คืนค่าสถานที่
1. Site access|1. สิทธิ์สถานที่
2. Project access|2. สิทธิ์โครงการ
All sites, including future sites|ทุกสถานที่ รวมสถานที่ในอนาคต
All projects within selected sites, including future visits|ทุกโครงการในสถานที่ที่เลือก รวมงานบริการในอนาคต
Select at least one site first.|เลือกอย่างน้อยหนึ่งสถานที่ก่อน
Only administrators can reset passwords. Current passwords are never displayed or stored as readable text.|เฉพาะผู้ดูแลระบบเท่านั้นที่รีเซ็ตรหัสผ่านได้ ระบบไม่แสดงหรือเก็บรหัสผ่านในรูปแบบข้อความที่อ่านได้
Administration|ผู้ดูแลระบบ
ADMINISTRATION|ผู้ดูแลระบบ
Sites|สถานที่
Site|สถานที่
Your sites|สถานที่ของคุณ
Site name|ชื่อสถานที่
New site|เพิ่มสถานที่
Create a site|สร้างสถานที่
Edit site name|แก้ไขชื่อสถานที่
Save site|บันทึกสถานที่
All sites|สถานที่ทั้งหมด
Unassigned projects|โครงการที่ยังไม่ระบุสถานที่
e.g. Singha Banglen|เช่น สิงห์ บางเลน
Site workspace view|มุมมองของสถานที่
Search machine ID|ค้นหารหัสเครื่องจักร
Optional replacement explanation|คำอธิบายจำนวนที่เปลี่ยน (ไม่บังคับ)
Add context for the next service visit|เพิ่มข้อมูลสำหรับงานบริการครั้งถัดไป
Reason (optional)|เหตุผล (ไม่บังคับ)
Additional explanation (optional)|รายละเอียดเพิ่มเติม (ไม่บังคับ)
Choose a reason…|เลือกเหตุผล…
Skip for now|ข้ามไปก่อน
More parts replaced than ordered|จำนวนที่เปลี่ยนมากกว่าจำนวนที่สั่ง
Fewer parts replaced than ordered|จำนวนที่เปลี่ยนน้อยกว่าจำนวนที่สั่ง
No explanation recorded|ยังไม่ได้ระบุเหตุผล
Add or edit explanation (optional)|เพิ่มหรือแก้ไขเหตุผล (ไม่บังคับ)
Used customer's spare stock|ใช้สต็อกอะไหล่ของลูกค้า
Reused customer's existing part|นำชิ้นส่วนเดิมของลูกค้ากลับมาใช้
Additional worn or damaged parts found|พบชิ้นส่วนสึกหรอหรือเสียหายเพิ่มเติม
Parts unavailable|ไม่มีอะไหล่พร้อมใช้งาน
Replacement not required|ไม่จำเป็นต้องเปลี่ยน
Partial replacement / work pending|เปลี่ยนบางส่วนหรือรอดำเนินการ
Other|อื่น ๆ
Year|ปี
Month|เดือน
All years|ทุกปี
All months|ทุกเดือน
Filter by service period|กรองตามช่วงงานบริการ
Machines|เครื่องจักร
Projects & machine history|โครงการและประวัติเครื่องจักร
Service visits, dates and checklists|งานบริการ วันที่ และรายการตรวจสอบ
Part replacement history across visits|ประวัติการเปลี่ยนอะไหล่ข้ามงานบริการ
Choose a machine|เลือกเครื่องจักร
Review recorded replacements across service projects.|ดูประวัติการเปลี่ยนอะไหล่จากโครงการบริการ
Material number|รหัสอะไหล่
Exact material number, including leading zeros|รหัสอะไหล่ตรงตามข้อมูล รวมเลขศูนย์นำหน้า
Find part history|ค้นหาประวัติอะไหล่
Clear search|ล้างการค้นหา
Service visit|งานบริการ
Part / position|อะไหล่ / ตำแหน่ง
Replacement explanation|คำอธิบายการเปลี่ยนอะไหล่
Load more history|โหลดประวัติเพิ่มเติม
Recorded: no parts replaced|บันทึกแล้ว: ไม่ได้เปลี่ยนอะไหล่
Open project checklist|เปิดรายการตรวจสอบโครงการ
Attachments|ไฟล์แนบ
Project attachments|ไฟล์แนบของโครงการ
Photos and PDF reports. Files are private until the Team Lead shares them with customers.|ภาพถ่ายและรายงาน PDF ไฟล์จะเป็นส่วนตัวจนกว่าหัวหน้าทีมจะแชร์ให้ลูกค้า
Checklist part|รายการอะไหล่
Project file|ไฟล์ของโครงการ
Upload photo or PDF · up to 10 MB|อัปโหลดภาพถ่ายหรือ PDF · ไม่เกิน 10 MB
Customer access|สิทธิ์ลูกค้า
Shared with customer|แชร์ให้ลูกค้า
No attachments available.|ไม่มีไฟล์แนบ
Load more|โหลดเพิ่มเติม
Delete this attachment permanently?|ลบไฟล์แนบนี้อย่างถาวรหรือไม่?
Shared data · refreshes every 30s|ข้อมูลส่วนกลาง · รีเฟรชทุก 30 วินาที
Manage project machines|จัดการเครื่องจักรในโครงการ
Project machines|เครื่องจักรในโครงการ
Manage machines|จัดการเครื่องจักร
Machines in this project|เครื่องจักรที่อยู่ในโครงการนี้
Add machines from Excel|เพิ่มเครื่องจักรจาก Excel
Add machines to project|เพิ่มเครื่องจักรเข้าโครงการ
New machines only · ordered parts · original files backed up|เฉพาะเครื่องใหม่ · อะไหล่ที่สั่งซื้อ · สำรองไฟล์ต้นฉบับ
No active machines|ไม่มีเครื่องจักรในขอบเขตงานปัจจุบัน
Import a machine export or restore a removed machine.|นำเข้าไฟล์เครื่องจักรหรือคืนค่าเครื่องจักรที่นำออก
Removed machines ·|เครื่องจักรที่นำออก ·
Removed|นำออกแล้ว
In project|อยู่ในโครงการ
Remove machine|นำเครื่องจักรออก
Restore machine|คืนค่าเครื่องจักร
Update issue|แก้ไขปัญหา
Comment shared|แชร์ความคิดเห็นแล้ว
Comment internal|ความคิดเห็นภายใน
Loading machines…|กำลังโหลดเครื่องจักร…
Select projects above to see their machines.|เลือกโครงการด้านบนเพื่อแสดงเครื่องจักรของโครงการนั้น
Only machines from the projects selected above are shown. Changing projects clears machine choices that no longer apply.|แสดงเฉพาะเครื่องจักรของโครงการที่เลือกด้านบน เมื่อเปลี่ยนโครงการระบบจะล้างเครื่องจักรที่ไม่เกี่ยวข้อง
Choose machines that belong to the selected projects.|เลือกเครื่องจักรที่อยู่ในโครงการที่กำหนด
Add machine exports to this visit, or remove and restore machines without losing their records.|นำเข้าไฟล์เครื่องจักรสำหรับการเข้าบริการครั้งนี้ หรือนำออกและคืนค่าเครื่องจักรโดยไม่สูญเสียข้อมูลเดิม
Reopen the project before changing its machines.|เปิดโครงการกลับมาทำงานก่อนเปลี่ยนเครื่องจักร
Sync or discard pending device saves before changing project machines.|ซิงค์หรือล้างรายการบนอุปกรณ์ที่รอบันทึกก่อนเปลี่ยนเครื่องจักรในโครงการ
Changes apply to this service visit only. Other projects using the same machine are unchanged.|การเปลี่ยนแปลงมีผลเฉพาะการเข้าบริการครั้งนี้ โครงการอื่นที่ใช้เครื่องเดียวกันยังคงเดิม
Removed machines are excluded from the checklist, dashboards, customer view and reports. Restore a machine to return its saved parts, issues and photos.|เครื่องจักรที่นำออกจะไม่แสดงในเช็กลิสต์ แดชบอร์ด หน้าลูกค้า และรายงาน คืนค่าเครื่องจักรเพื่อนำอะไหล่ ปัญหา และภาพที่บันทึกไว้กลับมา
Machine restored with its saved records.|คืนค่าเครื่องจักรพร้อมข้อมูลที่บันทึกไว้แล้ว
Machine removed from active scope. Its records are retained.|นำเครื่องจักรออกจากขอบเขตงานปัจจุบันแล้ว โดยยังเก็บข้อมูลเดิมไว้
Machines added. Original Excel files backed up.|เพิ่มเครื่องจักรและสำรองไฟล์ Excel ต้นฉบับแล้ว
A selected machine already exists in this project. Restore removed machines instead of importing them again.|เครื่องจักรที่เลือกมีอยู่ในโครงการแล้ว โปรดคืนค่าเครื่องจักรที่นำออกแทนการนำเข้าซ้ำ
Each machine export must contain at least one ordered part.|ไฟล์เครื่องจักรแต่ละไฟล์ต้องมีอะไหล่ที่สั่งซื้ออย่างน้อยหนึ่งรายการ
Choose remove or restore.|เลือกนำออกหรือคืนค่า
Confirm the machine name.|ยืนยันชื่อเครื่องจักร
Machine scope already changed. Refresh first.|ขอบเขตเครื่องจักรเปลี่ยนไปแล้ว โปรดรีเฟรชก่อน
Keep between 1 and 4,000 stored parts per project, including removed machines.|เก็บอะไหล่รวมระหว่าง 1 ถึง 4,000 รายการต่อโครงการ รวมเครื่องจักรที่นำออกแล้ว
Machine is removed from this project.|เครื่องจักรถูกนำออกจากโครงการนี้แล้ว
Project assignments|การกำหนดสิทธิ์โครงการ
Your access password|รหัสผ่านสำหรับสิทธิ์ของคุณ
Choose individual visits to avoid granting access to future work on the same machine.|เลือกการเข้าบริการแต่ละครั้งเพื่อป้องกันการให้สิทธิ์งานในอนาคตของเครื่องจักรเดิม
Approve the issue before sharing its photos.|อนุมัติปัญหาก่อนแชร์ภาพให้ลูกค้า
Company access changed. Please sign in again.|สิทธิ์บริษัทเปลี่ยนแปลง กรุณาเข้าสู่ระบบอีกครั้ง
Sign in using your company access.|กรุณาเข้าสู่ระบบด้วยสิทธิ์บริษัทของคุณ
Enter a company and choose project access.|กรอกชื่อบริษัทและเลือกสิทธิ์โครงการ
Company not found.|ไม่พบบริษัท
Company already exists.|มีบริษัทนี้แล้ว
Enter project details.|กรอกรายละเอียดโครงการ
Project dates must include existing meeting dates.|วันที่โครงการต้องครอบคลุมวันที่ประชุมที่บันทึกไว้
Photo record changed. Refresh first.|ข้อมูลภาพเปลี่ยนแปลง กรุณารีเฟรชก่อน
Choose a photo and visibility.|เลือกภาพและการมองเห็น
Project reference:|เลขอ้างอิงโครงการ:
Team Lead ·|หัวหน้าทีม ·
Engineers ·|วิศวกร ·
Customers ·|ลูกค้า ·
sessions|เซสชัน
 · Current visit| · การเข้าบริการครั้งปัจจุบัน
Saved quantities, work statuses and photos selected for sharing can be seen by assigned customer companies.|บริษัทลูกค้าที่ได้รับมอบหมายสามารถเห็นจำนวนที่บันทึก สถานะงาน และภาพที่เลือกแชร์
Engineer issue comments and photos require separate Team Lead review and sharing. Customers see issue status without internal details.|ความคิดเห็นและภาพปัญหาจากวิศวกรต้องผ่านการพิจารณาและแชร์โดยหัวหน้าทีม ลูกค้าเห็นสถานะปัญหาโดยไม่เห็นรายละเอียดภายใน

Choose company|เลือกบริษัท
Company name|ชื่อบริษัท
Company|บริษัท
Company name assigned by Team Lead|ชื่อบริษัทที่หัวหน้าทีมกำหนด
Note visibility|การมองเห็นบันทึก
Your name|ชื่อของคุณ
Site / service type / visit date|สถานที่ / ประเภทงาน / วันที่เข้าบริการ
Customer company accounts|บัญชีบริษัทลูกค้า
+ Create company access|+ สร้างสิทธิ์บริษัทลูกค้า
Company password|รหัสผ่านบริษัท
Save company access|บันทึกสิทธิ์บริษัท
Delete company access|ลบสิทธิ์บริษัท
Access enabled|เปิดใช้งานสิทธิ์
All projects, including future visits|ทุกโครงการ รวมถึงการเข้าบริการในอนาคต
Internal only|ภายในเท่านั้น
Shared with customers|แชร์กับลูกค้า
Make internal|เปลี่ยนเป็นภายใน
Share photo with customers|แชร์ภาพกับลูกค้า
Selected photo preview|ตัวอย่างภาพที่เลือก
Online users|ผู้ใช้ออนไลน์
Online status unavailable|ไม่สามารถตรวจสอบสถานะออนไลน์
Checking online users…|กำลังตรวจสอบผู้ใช้ออนไลน์…
No machine selected|ยังไม่ได้เลือกเครื่องจักร
Project list|รายการโครงการ
Legacy customer access|สิทธิ์ลูกค้าแบบเดิม
Internal working record|ข้อมูลการทำงานภายใน
Shared customer comment|ความคิดเห็นที่แชร์กับลูกค้า
Customer comment not published|ยังไม่เผยแพร่ความคิดเห็นสำหรับลูกค้า
No customer update published yet.|ยังไม่มีข้อมูลอัปเดตที่เผยแพร่สำหรับลูกค้า
Project details|รายละเอียดโครงการ
Save project details|บันทึกรายละเอียดโครงการ
Service visits for these machines|ประวัติการเข้าบริการเครื่องจักรเหล่านี้
Current visit|การเข้าบริการครั้งปัจจุบัน
Part issues|ปัญหาอะไหล่
All part issues, with customer comments and photos published separately.|แสดงปัญหาอะไหล่ทั้งหมด โดยเผยแพร่ความคิดเห็นและภาพสำหรับลูกค้าแยกกัน
Each visit has its own checklist, dates and project reference. Open the correct visit before recording work.|แต่ละครั้งมีเช็กลิสต์ วันที่ และเลขอ้างอิงโครงการแยกกัน โปรดเปิดครั้งที่ถูกต้องก่อนบันทึกงาน
Each service visit keeps its own project record, even for the same machine.|แต่ละครั้งที่เข้าบริการมีข้อมูลโครงการแยกกัน แม้เป็นเครื่องจักรเดิม
Create a new project for each service visit. Reusing a machine ID does not merge checklists or history.|สร้างโครงการใหม่สำหรับการเข้าบริการแต่ละครั้ง การใช้รหัสเครื่องเดิมจะไม่รวมเช็กลิสต์หรือประวัติ
The same machine has another project with overlapping dates. Check the project and dates before creating this visit.|เครื่องจักรนี้มีโครงการอื่นที่มีวันที่ทับซ้อน โปรดตรวจสอบโครงการและวันที่ก่อนสร้างรายการครั้งนี้
Projects must also be shared in Project settings. Same-machine visits are assigned separately.|ต้องเปิดแชร์ในตั้งค่าโครงการด้วย การเข้าบริการแต่ละครั้งของเครื่องเดิมกำหนดสิทธิ์แยกกัน
New photos are internal by default. Team Lead selects each photo to share. Issue photos also require issue approval.|ภาพใหม่เป็นข้อมูลภายใน หัวหน้าทีมเลือกแชร์แต่ละภาพ ภาพปัญหาต้องได้รับอนุมัติปัญหาด้วย
New issue photos are internal. After approval, Team Lead can share selected photos separately.|ภาพปัญหาใหม่เป็นข้อมูลภายใน หลังอนุมัติหัวหน้าทีมสามารถเลือกแชร์ภาพแยกกัน
Photo saved as internal. Team Lead can share it with customers.|บันทึกภาพเป็นข้อมูลภายในแล้ว หัวหน้าทีมสามารถแชร์ให้ลูกค้า
Each company has its own password and project access. Customers enter their own name and the assigned company name at sign-in.|แต่ละบริษัทมีรหัสผ่านและสิทธิ์โครงการของตนเอง ลูกค้ากรอกชื่อของตนและชื่อบริษัทที่กำหนดเมื่อเข้าสู่ระบบ
Creating the first company account replaces legacy shared customer sign-in and signs out legacy customer sessions. Existing company access remains separate.|การสร้างบัญชีบริษัทแรกจะแทนที่การเข้าสู่ระบบลูกค้าแบบรหัสร่วมเดิมและออกจากระบบเดิม สิทธิ์บริษัทอื่นยังแยกกัน
Company access saved. Affected customer sessions must sign in again.|บันทึกสิทธิ์บริษัทแล้ว ลูกค้าที่ได้รับผลกระทบต้องเข้าสู่ระบบใหม่
Company access removed.|ลบสิทธิ์บริษัทแล้ว
Active sessions in the last 65 seconds. Names and work details appear according to your access.|เซสชันที่ใช้งานในช่วง 65 วินาที ระบบแสดงชื่อและรายละเอียดงานตามสิทธิ์ของคุณ
Connection lost. Last known users may no longer be online.|ขาดการเชื่อมต่อ ผู้ใช้ที่แสดงล่าสุดอาจไม่ได้ออนไลน์แล้ว
Only assigned customer companies can open this project when sharing is enabled.|เฉพาะบริษัทลูกค้าที่ได้รับมอบหมายเท่านั้นที่เปิดโครงการนี้ได้เมื่อเปิดแชร์
Enter your own name. Your company access is assigned by the Team Lead.|กรอกชื่อของคุณ สิทธิ์บริษัทกำหนดโดยหัวหน้าทีม
All project issues are listed. Only published customer comments and selected photos are shown.|แสดงปัญหาทั้งหมดของโครงการ โดยแสดงเฉพาะความคิดเห็นที่เผยแพร่และภาพที่เลือกแชร์
Issue status and published customer updates|สถานะปัญหาและข้อมูลอัปเดตที่เผยแพร่ให้ลูกค้า

OVERHAUL WORKSPACE|พื้นที่ทำงานโอเวอร์ฮอล
Connected project delivery|ข้อมูลโครงการที่เชื่อมถึงกัน
Projects|โครงการ
Project|โครงการ
Team overview|ภาพรวมทีม
Customer overview|ภาพรวมลูกค้า
Replacement checklist|รายการตรวจสอบการเปลี่ยนอะไหล่
Parts replacement checklist|รายการตรวจสอบการเปลี่ยนอะไหล่
Parts issues|ปัญหาอะไหล่
Original imports|ไฟล์นำเข้าต้นฉบับ
Daily notes|บันทึกประจำวัน
Issue approvals|อนุมัติรายงานปัญหา
Access & passwords|สิทธิ์และรหัสผ่าน
Recently deleted|รายการที่ลบล่าสุด
Sign out|ออกจากระบบ
Workspace|พื้นที่ทำงาน
PROJECT WORKSPACE|พื้นที่โครงการ
ADMINISTRATION|การดูแลระบบ
PROJECT PORTFOLIO|รายการโครงการ
PROJECT CONTROL|การติดตามโครงการ
ORDERED PARTS|อะไหล่ที่สั่งซื้อ
QUALITY & EXCEPTIONS|คุณภาพและข้อยกเว้น
TEAM LEAD ADMINISTRATION|การดูแลระบบของหัวหน้าทีม
TEAM LEAD INBOX|กล่องงานของหัวหน้าทีม
CUSTOMER PROJECT OVERVIEW|ภาพรวมโครงการสำหรับลูกค้า
REPORTED WORK PROGRESS|ความคืบหน้าที่บันทึกไว้
SOURCE TRACEABILITY|การตรวจสอบย้อนกลับ
RECOVERY|การกู้คืน
All projects|โครงการทั้งหมด
New project|สร้างโครงการ
New part|เพิ่มอะไหล่
All|ทั้งหมด
Active|กำลังดำเนินการ
Finished|ปิดโครงการแล้ว
Visible projects|โครงการที่เข้าถึงได้
Keep every machine in view|ติดตามทุกเครื่องจักรในโครงการ
Your project updates|ความคืบหน้าโครงการของคุณ
One shared checklist, clear replacement checks and a complete project record.|รายการตรวจสอบร่วมกัน พร้อมข้อมูลการเปลี่ยนอะไหล่และประวัติโครงการ
Live progress and quality information shared by your team lead.|ข้อมูลความคืบหน้าและคุณภาพที่หัวหน้าทีมแบ่งปัน
Shared with customer|แบ่งปันให้ลูกค้าแล้ว
Internal workspace|พื้นที่ภายในทีม
Live shared workspace|พื้นที่ทำงานร่วมกัน
Project overview|ภาพรวมโครงการ
Project settings|ตั้งค่าโครงการ
All projects|โครงการทั้งหมด
Print / Save PDF|พิมพ์ / บันทึก PDF
Final Excel|ไฟล์ Excel สรุปโครงการ
Refresh project|รีเฟรชโครงการ
Work progress|ความคืบหน้างาน
Replacement checks matched|เปลี่ยนครบตามแผน
Open part issues|ปัญหาอะไหล่ที่ยังไม่ปิด
Blocked tasks|งานที่ติดขัด
Team action required|ต้องดำเนินการโดยทีม
Work status by machine|สถานะงานแยกตามเครื่องจักร
Progress by machine|ความคืบหน้าแต่ละเครื่อง
Every imported ordered part, grouped by recorded status|อะไหล่ที่สั่งซื้อทั้งหมด แยกตามสถานะที่บันทึก
Parts replacement checks|ตรวจสอบจำนวนอะไหล่ที่เปลี่ยน
Line-by-line comparison with Qty ordered|เปรียบเทียบกับจำนวนที่สั่งซื้อเป็นรายรายการ
Priority part issues|ปัญหาอะไหล่ที่ต้องติดตาม
Unresolved issues needing attention|ปัญหาที่ยังไม่ปิดและต้องดำเนินการ
Engineering save activity|กิจกรรมการบันทึกงานของทีมวิศวกร
Server-recorded part updates in the last 14 days|รายการบันทึกอะไหล่บนระบบในช่วง 14 วันที่ผ่านมา
Latest project activity|กิจกรรมล่าสุดของโครงการ
Recorded by the shared server|บันทึกโดยระบบกลาง
Action required|งานที่ต้องดำเนินการ
Issue reviews, blocked work, replacement exceptions and unfinished parts|รายงานที่รอพิจารณา งานติดขัด จำนวนเปลี่ยนผิดแผน และงานที่ยังไม่เสร็จ
No outstanding actions.|ไม่มีงานค้างที่ต้องดำเนินการ
Show fewer|แสดงน้อยลง
No open part issues|ไม่มีปัญหาอะไหล่ที่ยังเปิดอยู่
No open|ไม่มีรายการเปิดอยู่
New quality updates will appear here.|ข้อมูลคุณภาพใหม่จะแสดงที่นี่
Activity starts with the first save|กิจกรรมจะแสดงเมื่อเริ่มบันทึกงาน
Names and dates are recorded automatically.|ชื่อผู้บันทึกและวันที่จะถูกบันทึกอัตโนมัติ
Progress you can follow|ติดตามความคืบหน้าของคุณ
Shared quality actions|ปัญหาคุณภาพที่แบ่งปัน
Approved updates from the project team|ข้อมูลที่ทีมโครงการอนุมัติแล้ว
What these measures mean|ความหมายของตัวชี้วัด
Parts marked Done by the engineering team.|รายการอะไหล่ที่ทีมวิศวกรบันทึกว่าเสร็จแล้ว
Replaced quantity matches the ordered quantity for that individual part.|จำนวนที่เปลี่ยนตรงกับจำนวนที่สั่งซื้อของรายการนั้น
Customer-facing issues shared by the team lead. Internal notes are not displayed.|ปัญหาที่หัวหน้าทีมแบ่งปันให้ลูกค้า โดยไม่แสดงบันทึกภายใน
These indicators do not replace formal machine acceptance.|ตัวชี้วัดเหล่านี้ไม่ใช้แทนการตรวจรับเครื่องจักรอย่างเป็นทางการ
Quality actions|การดำเนินการด้านคุณภาพ
Parts awaiting replacement entry|รายการที่ยังไม่บันทึกจำนวนเปลี่ยน
No received quantity saved yet|ยังไม่บันทึกจำนวน
Replacement checks|ผลตรวจสอบการเปลี่ยนอะไหล่
Replacement check|ผลตรวจสอบการเปลี่ยนอะไหล่
Parts and replacement checks|อะไหล่และผลการเปลี่ยน
Parts & replacements|อะไหล่และการเปลี่ยน
reported complete|รายงานว่าเสร็จแล้ว
Work complete %|งานเสร็จ %
Receipt checks matched %|เปลี่ยนครบตามแผน %
Replacement checks matched %|เปลี่ยนครบตามแผน %
Not started|ยังไม่เริ่ม
In progress|กำลังดำเนินการ
Blocked|ติดขัด
Done|เสร็จแล้ว
Matched|เปลี่ยนครบตามแผน
Short|ยังเปลี่ยนไม่ครบ
Over|เกินจำนวนตามแผน
Not recorded|ยังไม่บันทึก
Unknown expected|ไม่ทราบจำนวนตามแผน
Replaced as planned|เปลี่ยนครบตามแผน
Not fully replaced|ยังเปลี่ยนไม่ครบ
Above planned quantity|เกินจำนวนตามแผน
Replacement not recorded|ยังไม่บันทึกการเปลี่ยน
Planned quantity unknown|ไม่ทราบจำนวนตามแผน
Search parts|ค้นหาอะไหล่
Material, description or Order no.…|รหัสอะไหล่ รายละเอียด หรือเลขที่ใบสั่งซื้อ…
Machine|เครื่องจักร
Category|หมวดหมู่
All categories|ทุกหมวดหมู่
Task status|สถานะงาน
Material / description|รหัส / รายละเอียดอะไหล่
Machine / category|เครื่องจักร / หมวดหมู่
Order no. / position|เลขที่ใบสั่งซื้อ / ตำแหน่ง
Qty|จำนวน
Recommended|จำนวนแนะนำ
Ordered|จำนวนที่สั่งซื้อ
Replaced|จำนวนที่เปลี่ยน
Owner|ผู้บันทึก
Modified|วันที่แก้ไข
Status|สถานะ
Photo|รูปภาพ
Actions|การดำเนินการ
Enter replaced qty|บันทึกจำนวนที่เปลี่ยน
Replacement comparison uses Qty ordered|เปรียบเทียบกับจำนวนที่สั่งซื้อ
View photo|ดูรูปภาพ
Add photo|เพิ่มรูปภาพ
No photo|ไม่มีรูปภาพ
Edit part|แก้ไขรายการ
Read only|อ่านอย่างเดียว
Onsite addition|เพิ่มระหว่างปฏิบัติงาน
No matching parts|ไม่พบอะไหล่ที่ตรงกัน
No matching parts.|ไม่พบอะไหล่ที่ตรงกัน
Try another material, description, Order no., machine or category.|ลองค้นหารหัส รายละเอียด เลขที่ใบสั่งซื้อ เครื่องจักร หรือหมวดหมู่อื่น
Previous page|หน้าก่อนหน้า
Next page|หน้าถัดไป
Overhaul workflow and status guide|ขั้นตอนโอเวอร์ฮอลและคำอธิบายสถานะ
Identify the replacement scope.|ยืนยันขอบเขตการเปลี่ยนอะไหล่
Record overhaul work.|บันทึกงานโอเวอร์ฮอล
Record the outcome.|บันทึกผลการทำงาน
Review and hand over.|ทบทวนและส่งมอบงาน
Confirm the machine, material and order position. Record how many parts have actually been replaced. Report wrong, missing or damaged parts.|ตรวจสอบเครื่องจักร รหัสอะไหล่ และตำแหน่งใบสั่งซื้อ บันทึกจำนวนที่เปลี่ยนจริง และรายงานอะไหล่ผิด ขาด หรือเสียหาย
Follow the authorized service procedure. Use In progress while working and Blocked when a decision or part is needed.|ปฏิบัติตามขั้นตอนบริการที่ได้รับอนุญาต ใช้สถานะกำลังดำเนินการขณะทำงาน และติดขัดเมื่อรอการตัดสินใจหรืออะไหล่
Save the replacement result, exceptions and optional photos. Mark Done for completed work. Replacement quantity matching remains a separate check.|บันทึกผลการเปลี่ยน ข้อยกเว้น และรูปภาพถ้ามี เลือกเสร็จแล้วเมื่องานเสร็จ โดยตรวจสอบจำนวนที่เปลี่ยนแยกต่างหาก
Team Lead reviews issues and customer sharing, then finishes the project and keeps the Excel and PDF records.|หัวหน้าทีมทบทวนปัญหาและการแบ่งปันให้ลูกค้า จากนั้นปิดโครงการและเก็บไฟล์ Excel และ PDF
Existing status records remain unchanged. Done records reported work completion and does not certify installation quality or machine acceptance.|สถานะเดิมยังคงอยู่ สถานะเสร็จแล้วเป็นการรายงานความคืบหน้า ไม่ใช่การรับรองคุณภาพติดตั้งหรือการตรวจรับเครื่อง
Update part|อัปเดตรายการอะไหล่
Add a part|เพิ่มรายการอะไหล่
Material number|รหัสอะไหล่
Description|รายละเอียด
Order no.|เลขที่ใบสั่งซื้อ
Order position|ตำแหน่งใบสั่งซื้อ
Qty recommended|จำนวนแนะนำ
Qty ordered|จำนวนที่สั่งซื้อ
Qty replaced|จำนวนที่เปลี่ยน
Optional|ไม่บังคับ
Required for Done|ต้องระบุเมื่อเลือกเสร็จแล้ว
Work record / internal comment|บันทึกงาน / ความเห็นภายใน
Record what was replaced or checked, the result and any exception. Customer reports exclude this internal record.|ระบุสิ่งที่เปลี่ยนหรือตรวจสอบ ผลการทำงาน และข้อยกเว้น รายงานลูกค้าจะไม่แสดงบันทึกภายในนี้
Replacement / check performed, result, exception or linked issue…|งานเปลี่ยนหรือตรวจสอบ ผลงาน ข้อยกเว้น หรือปัญหาที่เกี่ยวข้อง…
Owner on save:|ผู้บันทึกเมื่อกดบันทึก:
Date modified: set automatically|วันที่แก้ไข: บันทึกอัตโนมัติ
Save part|บันทึกรายการ
Saving…|กำลังบันทึก…
Protected part information|ข้อมูลอะไหล่ที่ป้องกันการแก้ไข
Fill blank information|กรอกข้อมูลในช่องว่าง
Protected quantity|จำนวนที่ป้องกันการแก้ไข
Editable quantity|แก้ไขจำนวนได้
Report a part issue|รายงานปัญหาอะไหล่
After saving, use Add photo on the part row.|หลังบันทึก ให้เพิ่มรูปภาพจากแถวของอะไหล่
Owner and modification date are set automatically on save.|ผู้บันทึกและวันที่แก้ไขจะถูกบันทึกอัตโนมัติ
Report issue|รายงานปัญหา
Track warranty concerns, damage, shortages and unusual part conditions.|ติดตามปัญหาการรับประกัน ความเสียหาย จำนวนขาด และความผิดปกติของอะไหล่
Customer-facing quality summaries published by the team lead.|สรุปข้อมูลคุณภาพสำหรับลูกค้าที่หัวหน้าทีมเผยแพร่
Find related part|ค้นหาอะไหล่ที่เกี่ยวข้อง
Search anything about the part…|ค้นหาข้อมูลเกี่ยวกับอะไหล่…
Search material, description, machine, category, order number, position, status or comments.|ค้นหารหัส รายละเอียด เครื่องจักร หมวด เลขใบสั่งซื้อ ตำแหน่ง สถานะ หรือความเห็น
Matching parts|รายการที่ตรงกับการค้นหา
Selected related part|อะไหล่ที่เลือก
Choose a result above…|เลือกรายการจากผลการค้นหาด้านบน…
Issue type|ประเภทปัญหา
Severity|ระดับความรุนแรง
Internal details|รายละเอียดภายใน
Reason for severity ranking|เหตุผลของระดับความรุนแรง
Explain the consequence, current impact and available workaround.|อธิบายผลที่อาจเกิดขึ้น ผลกระทบปัจจุบัน และวิธีรับมือที่มี
Resolution|การแก้ไขปัญหา
Follow-up owner|ผู้รับผิดชอบติดตาม
Follow-up due date|กำหนดวันติดตาม
Next action|สิ่งที่ต้องทำต่อ
These three fields appear in the customer report when this issue is approved and shared.|ข้อมูลสามช่องนี้จะแสดงในรายงานลูกค้าเมื่อปัญหาได้รับอนุมัติและเผยแพร่
Customer-facing summary|สรุปสำหรับลูกค้า
Team Lead decision|การพิจารณาของหัวหน้าทีม
Response to engineer|ข้อเสนอแนะถึงวิศวกร
Share an approved summary with the customer|แบ่งปันสรุปที่อนุมัติแล้วให้ลูกค้า
Severity reason:|เหตุผลระดับความรุนแรง:
Team Lead response:|คำตอบหัวหน้าทีม:
Quality / warranty|คุณภาพ / การรับประกัน
Missing / short shipment|อะไหล่สูญหาย / ส่งมาไม่ครบ
Damaged|เสียหาย
Wrong part|อะไหล่ผิด
Unusual condition|สภาพผิดปกติ
Other|อื่น ๆ
Low|ต่ำ
Medium|ปานกลาง
High|สูง
Critical|วิกฤต
Open|ยังไม่ปิด
Investigating|กำลังตรวจสอบ
Resolved|แก้ไขแล้ว
Pending|รอพิจารณา
Approved|อนุมัติแล้ว
Changes requested|ขอให้แก้ไข
Edit|แก้ไข
Update|อัปเดต
Save issue|บันทึกปัญหา
Severity criteria — how to rank a part issue|เกณฑ์ประเมินความรุนแรงของปัญหาอะไหล่
Critical:|วิกฤต:
High:|สูง:
Medium:|ปานกลาง:
Low:|ต่ำ:
Use the highest applicable impact. These are project reporting criteria; follow site safety procedures for technical decisions.|เลือกตามผลกระทบสูงสุดที่เกี่ยวข้อง เกณฑ์นี้ใช้รายงานโครงการ การตัดสินใจทางเทคนิคต้องปฏิบัติตามความปลอดภัยของพื้นที่
State what may happen, what is affected, whether work can continue and why the selected level fits. A photo alone is not a severity justification.|ระบุสิ่งที่อาจเกิดขึ้น สิ่งที่ได้รับผลกระทบ ทำงานต่อได้หรือไม่ และเหตุผลที่เลือกระดับนี้ รูปภาพเพียงอย่างเดียวไม่เพียงพอ
This submission will await Team Lead approval. Changes to an approved issue require a new review.|รายงานนี้จะรอหัวหน้าทีมอนุมัติ หากแก้ไขรายการที่อนุมัติแล้วจะต้องพิจารณาใหม่
An issue photo is shared with customers only when admin publishes this issue.|ลูกค้าจะเห็นรูปปัญหาเมื่อผู้ดูแลเผยแพร่รายงานนี้เท่านั้น
Up to 8 photos · JPEG, PNG or WebP · damage, warranty or unusual conditions|สูงสุด 8 รูป · JPEG, PNG หรือ WebP · ความเสียหาย การรับประกัน หรือความผิดปกติ
Meetings and project notes|บันทึกประชุมและโครงการ
Keep decisions and follow-up actions alongside the project.|เก็บข้อสรุปและงานติดตามไว้กับโครงการ
Add note|เพิ่มบันทึก
Meeting date|วันที่ประชุม
Summary|สรุป
Decisions|ข้อตัดสินใจ
Follow-up action|งานติดตาม
Save note|บันทึกข้อมูล
Author is filled from your login.|ผู้บันทึกมาจากชื่อที่เข้าสู่ระบบ
Saved by your login name, with a server timestamp.|บันทึกด้วยชื่อที่เข้าสู่ระบบและเวลาจากเซิร์ฟเวอร์
No meeting notes yet|ยังไม่มีบันทึกการประชุม
Capture your next daily meeting or onsite decision.|บันทึกการประชุมครั้งถัดไปหรือข้อสรุปหน้างาน
Original Excel imports|ไฟล์ Excel ต้นฉบับ
Unfiltered copies of the original machine exports, including parts without an Order no. Checklist contents are unchanged.|เก็บสำเนาไฟล์เครื่องจักรต้นฉบับ รวมรายการที่ไม่มีเลขที่ใบสั่งซื้อ โดยไม่เปลี่ยนรายการตรวจสอบ
Add or retry original-file backup|เพิ่มหรืออัปโหลดไฟล์สำรองใหม่
For projects created before this feature, select the original files again. Up to 15 MB per file.|โครงการเก่าให้เลือกไฟล์ต้นฉบับอีกครั้ง ไฟล์ละไม่เกิน 15 MB
Download original|ดาวน์โหลดต้นฉบับ
No original files backed up yet|ยังไม่มีไฟล์ต้นฉบับสำรอง
The Team Lead can attach original exports here. Existing checklist data stays unchanged.|หัวหน้าทีมเพิ่มไฟล์ต้นฉบับได้ที่นี่ โดยไม่เปลี่ยนข้อมูลในรายการตรวจสอบ
Project name|ชื่อโครงการ
Site / line / overhaul project|สถานที่ / สายการผลิต / โครงการโอเวอร์ฮอล
Start date|วันเริ่มต้น
End date|วันสิ้นสุด
Choose project dates|เลือกวันเริ่มต้นและสิ้นสุด
Select machine Excel exports|เลือกไฟล์ Excel ของเครื่องจักร
Reading machine exports…|กำลังอ่านไฟล์เครื่องจักร…
Multiple .xlsx files · only parts with Order no. are imported|เลือก .xlsx ได้หลายไฟล์ · นำเข้าเฉพาะอะไหล่ที่มีเลขที่ใบสั่งซื้อ
Machine / file|เครื่องจักร / ไฟล์
Import|นำเข้า
Skipped|ไม่นำเข้า
Create checklist|สร้างรายการตรวจสอบ
Creating…|กำลังสร้าง…
Customer access|สิทธิ์ลูกค้า
Visible to the customer role|ให้บทบาทลูกค้าเข้าถึงได้
The customer password can open projects explicitly shared with the customer role.|รหัสผ่านลูกค้าใช้เปิดโครงการที่แบ่งปันให้บทบาทลูกค้าเท่านั้น
Save customer access|บันทึกสิทธิ์ลูกค้า
Finish project|ปิดโครงการ
Reopen project|เปิดโครงการอีกครั้ง
Delete project|ลบโครงการ
Parts, issues and notes are retained in Recently deleted.|อะไหล่ ปัญหา และบันทึกจะยังอยู่ในรายการที่ลบล่าสุด
Deleted|ลบเมื่อ
Restore|กู้คืน
Delete permanently|ลบถาวร
No deleted projects|ไม่มีโครงการที่ลบ
Deleted projects can be restored here.|กู้คืนโครงการที่ลบได้ที่นี่
Restore a project, or permanently erase it after confirmation.|กู้คืนโครงการ หรือลบถาวรหลังยืนยัน
Retry photo cleanup|ลองล้างรูปภาพอีกครั้ง
Permanently delete project|ลบโครงการถาวร
Export any report you need before deleting.|ส่งออกรายงานที่ต้องใช้ก่อนลบ
I understand this cannot be undone.|ฉันเข้าใจว่าไม่สามารถย้อนกลับได้
Customer sharing check|ตรวจสอบการแบ่งปันให้ลูกค้า
Review your saved checklist before leaving. Engineer issues require Team Lead approval and separate customer publication.|ตรวจสอบรายการก่อนออกจากหน้านี้ ปัญหาจากวิศวกรต้องให้หัวหน้าทีมอนุมัติ และกำหนดการเผยแพร่ให้ลูกค้าแยกต่างหาก
Stay on checklist|อยู่ที่รายการตรวจสอบ
Continue|ดำเนินการต่อ
No pending approvals|ไม่มีรายการรออนุมัติ
New engineer submissions appear here automatically.|รายงานใหม่จากวิศวกรจะแสดงที่นี่อัตโนมัติ
Engineer submissions and changes need your review. Approval and customer publication are separate decisions.|รายงานและการแก้ไขจากวิศวกรต้องผ่านการพิจารณา การอนุมัติและการเผยแพร่ให้ลูกค้าเป็นคนละขั้นตอน
Engineer accounts|บัญชีวิศวกร
Choose engineer|เลือกวิศวกร
+ Create engineer account|+ สร้างบัญชีวิศวกร
Engineer username|ชื่อผู้ใช้วิศวกร
Real engineer name|ชื่อจริงของวิศวกร
Access enabled|เปิดใช้งานบัญชี
All projects, including future projects|ทุกโครงการ รวมโครงการใหม่ในอนาคต
All machines, including future additions|ทุกเครื่องจักร รวมเครื่องใหม่ในอนาคต
Machine permissions apply only inside the assigned projects. Restricted engineers cannot read project-wide daily notes.|สิทธิ์เครื่องจักรใช้ภายในโครงการที่กำหนดเท่านั้น วิศวกรที่จำกัดเครื่องจักรจะไม่เห็นบันทึกระดับโครงการ
Import a project to make machine names available.|นำเข้าโครงการก่อนเพื่อแสดงรายชื่อเครื่องจักร
Reset individual password|ตั้งรหัสผ่านส่วนบุคคลใหม่
Individual password|รหัสผ่านส่วนบุคคล
Engineer password|รหัสผ่านวิศวกร
Confirm engineer password|ยืนยันรหัสผ่านวิศวกร
New password (leave blank to keep current)|รหัสผ่านใหม่ (เว้นว่างเพื่อใช้รหัสเดิม)
Set individual password (currently uses legacy role password)|ตั้งรหัสผ่านส่วนบุคคล (ปัจจุบันใช้รหัสตามบทบาทเดิม)
Your current admin password|รหัสผ่านผู้ดูแลปัจจุบันของคุณ
Save engineer account|บันทึกบัญชีวิศวกร
Delete engineer access|ลบสิทธิ์วิศวกร
Save machine access|บันทึกสิทธิ์เครื่องจักร
Passwords are never shown after saving. A reset signs out this engineer. Individual passwords replace the shared Engineer password for this account.|ระบบไม่แสดงรหัสผ่านหลังบันทึก การตั้งรหัสใหม่จะออกจากระบบของวิศวกรคนนี้ และใช้รหัสส่วนบุคคลแทนรหัสร่วม
Manage engineer accounts, project and machine assignments, role passwords and admin recovery in one place.|จัดการบัญชีวิศวกร สิทธิ์โครงการและเครื่องจักร รหัสผ่านตามบทบาท และการกู้คืนผู้ดูแลในที่เดียว
Team Lead / Customer passwords and legacy Engineer password|รหัสหัวหน้าทีม / ลูกค้า และรหัสวิศวกรแบบเดิม
Role passwords|รหัสผ่านตามบทบาท
Workspace access|สิทธิ์เข้าพื้นที่ทำงาน
Change a role password|เปลี่ยนรหัสผ่านตามบทบาท
Role|บทบาท
New password|รหัสผ่านใหม่
Confirm new password|ยืนยันรหัสผ่านใหม่
Your current Team Lead password|รหัสผ่านหัวหน้าทีมปัจจุบันของคุณ
Change password|เปลี่ยนรหัสผ่าน
Protected|ป้องกันไว้
4–128 characters. Must differ from the other roles.|4–128 ตัวอักษร และต้องต่างจากรหัสบทบาทอื่น
Passwords do not match.|รหัสผ่านไม่ตรงกัน
Only team leads can reset passwords. Current passwords are never displayed or stored as readable text.|หัวหน้าทีมเท่านั้นที่ตั้งรหัสผ่านใหม่ได้ ระบบไม่แสดงหรือเก็บรหัสผ่านเป็นข้อความที่อ่านได้
Changing a password signs out sessions for that role, including your own if you change Team Lead.|การเปลี่ยนรหัสจะออกจากระบบทุกอุปกรณ์ของบทบาทนั้น รวมตัวคุณหากเปลี่ยนรหัสหัวหน้าทีม
Admin recovery and backup codes|การกู้คืนผู้ดูแลและรหัสสำรอง
Admin password backup|สำรองการเข้าถึงของผู้ดูแล
Current admin password|รหัสผ่านผู้ดูแลปัจจุบัน
Generate recovery codes|สร้างรหัสกู้คืน
Download recovery codes|ดาวน์โหลดรหัสกู้คืน
Save these now. They will not be shown again.|บันทึกรหัสเหล่านี้ทันที ระบบจะไม่แสดงอีก
Create eight one-time recovery codes. Save them offline before you forget your password. Codes are displayed only when generated; only protected hashes are stored.|สร้างรหัสกู้คืนใช้ครั้งเดียว 8 รหัส เก็บไว้นอกระบบ รหัสจะแสดงเฉพาะตอนสร้างและระบบเก็บเฉพาะค่าแฮช
On the login page choose Forgot admin password? and use one code to reset admin access. Never share these codes with engineers or customers.|ในหน้าเข้าสู่ระบบ เลือกลืมรหัสผ่านผู้ดูแล แล้วใช้รหัสกู้คืนหนึ่งรหัส ห้ามแบ่งปันรหัสเหล่านี้ให้วิศวกรหรือลูกค้า
Checking recovery…|กำลังตรวจสอบการกู้คืน…
Recovery is not configured. Generate and download your codes.|ยังไม่ได้ตั้งค่าการกู้คืน กรุณาสร้างและดาวน์โหลดรหัส
Every machine.|ทุกเครื่องจักร
One shared record.|ข้อมูลชุดเดียวกัน
Follow ordered parts from delivery through overhaul, with the latest saved data on every device.|ติดตามอะไหล่ตั้งแต่ส่งมอบจนถึงโอเวอร์ฮอล ด้วยข้อมูลล่าสุดทุกอุปกรณ์
Parts and receipt checks|อะไหล่และการตรวจสอบ
Quality and warranty actions|คุณภาพและการรับประกัน
A connected team workspace|พื้นที่ทำงานที่ทีมเข้าถึงร่วมกัน
PROJECT DELIVERY · ENGINEERING · QUALITY|การส่งมอบโครงการ · วิศวกรรม · คุณภาพ
Welcome to your workspace|ยินดีต้อนรับสู่พื้นที่ทำงาน
Choose your role and enter the correct username and password.|เลือกบทบาท แล้วกรอกชื่อผู้ใช้และรหัสผ่าน
Account type|ประเภทบัญชี
Team Lead|หัวหน้าทีม
Engineer|วิศวกร
Customer|ลูกค้า
Username|ชื่อผู้ใช้
Password|รหัสผ่าน
Your role password|รหัสผ่านของคุณ
Show password|แสดงรหัสผ่าน
Hide password|ซ่อนรหัสผ่าน
Sign in|เข้าสู่ระบบ
Signing in…|กำลังเข้าสู่ระบบ…
Forgot admin password?|ลืมรหัสผ่านผู้ดูแล?
Password-based access. No Google or Microsoft sign-in.|เข้าสู่ระบบด้วยรหัสผ่าน ไม่ต้องใช้บัญชี Google หรือ Microsoft
Use the username approved by the team lead. K. is a display prefix only.|ใช้ชื่อผู้ใช้ที่หัวหน้าทีมอนุมัติ K. เป็นเพียงคำนำหน้าที่แสดง
Use admin for the Team Lead account.|ใช้ admin สำหรับบัญชีหัวหน้าทีม
Enter any customer label.|กรอกชื่อหรือป้ายกำกับลูกค้า
Back to sign in|กลับสู่หน้าเข้าสู่ระบบ
Recovery code|รหัสกู้คืน
Your one-time recovery code|รหัสกู้คืนใช้ครั้งเดียวของคุณ
New admin password|รหัสผ่านผู้ดูแลใหม่
Reset admin password|ตั้งรหัสผ่านผู้ดูแลใหม่
No saved code? The owner of the Cloudflare account can arrange an administrator reset. Knowing the username alone cannot reset a password.|หากไม่มีรหัสกู้คืน ให้เจ้าของบัญชี Cloudflare จัดการรีเซ็ต การรู้ชื่อผู้ใช้อย่างเดียวไม่สามารถรีเซ็ตรหัสผ่านได้
Owner setup key|กุญแจตั้งค่าของเจ้าของระบบ
4+ characters|อย่างน้อย 4 ตัวอักษร
Set up workspace|ตั้งค่าพื้นที่ทำงาน
Connecting to the shared workspace…|กำลังเชื่อมต่อพื้นที่ทำงาน…
Loading shared project|กำลังโหลดโครงการ
Getting the latest saved data…|กำลังรับข้อมูลล่าสุด…
Dismiss|ปิดข้อความ
Close dialog|ปิดหน้าต่าง
Workspace home|หน้าหลัก
View issue photo|ดูรูปปัญหา
No photo attached|ยังไม่มีรูปภาพ
Click the photo to open it at full size.|คลิกรูปเพื่อดูขนาดเต็ม
JPEG, PNG or WebP · automatically resized|JPEG, PNG หรือ WebP · ปรับขนาดอัตโนมัติ
A part photo is optional.|รูปอะไหล่ไม่บังคับ
Remove selected photos|นำรูปที่เลือกออก
Upload photo|อัปโหลดรูป
Upload|อัปโหลด
Select photos|เลือกรูปภาพ
Cancel|ยกเลิก
Connection interrupted. Unsaved edits remain in the form.|การเชื่อมต่อขัดข้อง ข้อมูลที่ยังไม่บันทึกยังอยู่ในแบบฟอร์ม
Another device saved changes. Your form has not been overwritten. Reload the latest record before saving.|มีอุปกรณ์อื่นบันทึกข้อมูล แบบฟอร์มของคุณยังไม่ถูกเขียนทับ กรุณาโหลดข้อมูลล่าสุดก่อนบันทึก
Saved data changed on another device. Close this form and reload before continuing.|ข้อมูลถูกแก้ไขจากอีกอุปกรณ์ ปิดแบบฟอร์มและโหลดข้อมูลใหม่ก่อนดำเนินการ
Saved to the shared workspace.|บันทึกลงระบบกลางแล้ว
Saved on this device - waiting to sync. Shared owner and modification date update after sync.|บันทึกบนอุปกรณ์นี้แล้ว กำลังรอซิงค์ ชื่อผู้บันทึกและวันที่บนระบบกลางจะอัปเดตหลังซิงค์
Offline / connection interrupted|ออฟไลน์ / การเชื่อมต่อขัดข้อง
Working offline|กำลังทำงานออฟไลน์
Offline saves|รายการบันทึกออฟไลน์
Syncing device saves…|กำลังซิงค์ข้อมูลจากอุปกรณ์…
Shared data · refreshes every 5s|ข้อมูลร่วมกัน · รีเฟรชทุก 5 วินาที
Offline Save supports existing checklist parts. The project must already be open on this device. Pending values are a device preview until synced. Photos, new parts, issues, notes and administration need a connection. Keep this tab open for automatic sync.|บันทึกออฟไลน์ได้เฉพาะการแก้ไขอะไหล่ในรายการที่เปิดไว้แล้ว ข้อมูลที่รอซิงค์เป็นข้อมูลบนอุปกรณ์นี้เท่านั้น รูปภาพ การเพิ่มรายการ ปัญหา บันทึกประจำวัน และงานผู้ดูแลต้องเชื่อมต่อ เปิดแท็บนี้ไว้เพื่อซิงค์อัตโนมัติ
Sync now|ซิงค์ตอนนี้
Syncing…|กำลังซิงค์…
Download pending saves|ดาวน์โหลดรายการที่รอซิงค์
Review pending device saves|ตรวจสอบรายการบนอุปกรณ์ที่รอซิงค์
Review on latest record|ทบทวนกับข้อมูลล่าสุด
Discard device save|ทิ้งรายการบนอุปกรณ์นี้
Waiting to sync|รอซิงค์
pending|รอซิงค์
sending|กำลังซิงค์
retry|รอลองใหม่
conflict|ข้อมูลขัดแย้ง
blocked|สิทธิ์หรือโครงการไม่พร้อม
invalid|ต้องตรวจสอบข้อมูล
Connection interrupted. Saved changes remain on this device.|การเชื่อมต่อขัดข้อง ข้อมูลที่บันทึกยังอยู่บนอุปกรณ์นี้
Sign in again with the same account to sync.|เข้าสู่ระบบด้วยบัญชีเดิมเพื่อซิงค์
The record changed or the project finished. Review the latest project before applying this save.|ข้อมูลถูกเปลี่ยนหรือโครงการปิดแล้ว กรุณาทบทวนข้อมูลล่าสุดก่อนใช้รายการนี้
Access or project availability changed. Contact the Team Lead. This save has not been applied.|สิทธิ์หรือสถานะโครงการเปลี่ยน กรุณาติดต่อหัวหน้าทีม รายการนี้ยังไม่ถูกบันทึกลงระบบกลาง
The server could not accept this save. Review it before retrying.|ระบบกลางไม่รับรายการนี้ กรุณาตรวจสอบก่อนลองใหม่
Device save discarded.|ทิ้งรายการบนอุปกรณ์แล้ว
Review your device changes against the latest saved record. Save part to reapply them with the latest version.|ทบทวนข้อมูลบนอุปกรณ์เทียบกับข้อมูลล่าสุด แล้วกดบันทึกเพื่อนำไปใช้กับเวอร์ชันล่าสุด
Review: your device values are shown with the latest server version. Check them before Save part.|โหมดทบทวน: แสดงค่าจากอุปกรณ์พร้อมเวอร์ชันล่าสุดของระบบ ตรวจสอบก่อนกดบันทึก
Sync pending device saves before exporting a report.|ซิงค์รายการที่ค้างก่อนส่งออกรายงาน
Sync pending device saves before exporting a final report.|ซิงค์รายการที่ค้างก่อนส่งออกรายงานฉบับสุดท้าย
This action needs a connection. Offline Save supports edits to existing checklist parts.|การดำเนินการนี้ต้องเชื่อมต่อ บันทึกออฟไลน์รองรับการแก้ไขอะไหล่ที่มีอยู่แล้ว
Sync or discard pending device saves before finishing or deleting this project.|ซิงค์หรือทิ้งรายการที่ค้างก่อนปิดหรือลบโครงการ
This part has a queued save needing sync or review. Open Offline saves before editing it again.|อะไหล่นี้มีรายการรอซิงค์หรือทบทวน เปิดรายการบันทึกออฟไลน์ก่อนแก้ไขอีกครั้ง
Device storage is unavailable. Your changes have not been saved.|ไม่สามารถใช้พื้นที่เก็บข้อมูลบนอุปกรณ์ได้ การแก้ไขยังไม่ได้บันทึก
Could not save changes on this device. Keep the form open and try again.|บันทึกบนอุปกรณ์ไม่สำเร็จ กรุณาเปิดแบบฟอร์มไว้แล้วลองใหม่
Please sign in.|กรุณาเข้าสู่ระบบ
Your session expired. Please sign in again.|เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่
The username or password was not accepted, or access has not been approved.|ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง หรือยังไม่ได้รับอนุญาต
Your current admin password was not accepted.|รหัสผ่านผู้ดูแลปัจจุบันไม่ถูกต้อง
Your current team lead password was not accepted.|รหัสผ่านหัวหน้าทีมปัจจุบันไม่ถูกต้อง
Passwords must contain 4–128 characters.|รหัสผ่านต้องมี 4–128 ตัวอักษร
Each role must have a different password.|แต่ละบทบาทต้องใช้รหัสผ่านต่างกัน
This part changed on another device. Reload the latest version before saving.|อะไหล่ถูกแก้ไขจากอีกอุปกรณ์ กรุณาโหลดเวอร์ชันล่าสุดก่อนบันทึก
This project is finished. Ask the team lead to reopen it.|โครงการปิดแล้ว กรุณาให้หัวหน้าทีมเปิดโครงการอีกครั้ง
You do not have permission for this action.|คุณไม่มีสิทธิ์ดำเนินการนี้
Project not found.|ไม่พบโครงการ
Part not found or machine access is not allowed.|ไม่พบอะไหล่ หรือไม่มีสิทธิ์เครื่องจักรนี้
Quantities must be non-negative numbers.|จำนวนต้องเป็นตัวเลขที่ไม่ติดลบ
Qty replaced is required before marking a part Done. Enter 0 if none replaced.|ต้องระบุจำนวนที่เปลี่ยนก่อนเลือกเสร็จแล้ว หากไม่ได้เปลี่ยนให้ใส่ 0
Describe the issue.|กรุณาอธิบายปัญหา
Explain the severity ranking.|กรุณาระบุเหตุผลของระดับความรุนแรง
Describe the resolution before resolving the issue.|กรุณาอธิบายการแก้ไขก่อนปิดปัญหา
Too many failed attempts. Try again in 15 minutes.|ลองไม่สำเร็จหลายครั้ง กรุณาลองอีกครั้งใน 15 นาที
Your page session changed. Refresh and try again.|เซสชันเปลี่ยน กรุณารีเฟรชแล้วลองใหม่
The server could not complete this request. Please try again.|ระบบไม่สามารถดำเนินการได้ กรุณาลองอีกครั้ง
Failed to fetch|เชื่อมต่อระบบไม่สำเร็จ
Request failed.|ดำเนินการไม่สำเร็จ
NetworkError when attempting to fetch resource.|เครือข่ายขัดข้องขณะรับส่งข้อมูล
`;
export const TH=Object.fromEntries(pairs.trim().split('\n').filter(Boolean).map(line=>{const n=line.indexOf('|');return [line.slice(0,n),line.slice(n+1)];}));
Object.assign(TH,{
 'required':'จำเป็นต้องกรอก',
 'days':'วัน',
 'ordered parts':'รายการอะไหล่ที่สั่งซื้อ',
 'ordered parts ready to import':'รายการอะไหล่พร้อมนำเข้า',
 'Page':'หน้า',
 'of':'จาก',
 'All machines':'ทุกเครื่องจักร',
 '- project access':'- สิทธิ์โครงการ',
 '- machine access':'- สิทธิ์เครื่องจักร',
 'Loading project…':'กำลังโหลดโครงการ…',
 'Move this project to Recently deleted? All parts and notes can be restored.':'ย้ายโครงการไปยังรายการที่ลบล่าสุดหรือไม่? สามารถกู้คืนอะไหล่และบันทึกได้',
 'Generate new codes? All previous recovery codes will stop working.':'สร้างรหัสใหม่หรือไม่? รหัสกู้คืนเดิมทั้งหมดจะใช้ไม่ได้',
 'Discard this device save? It has not been confirmed as synced.':'ทิ้งรายการบนอุปกรณ์นี้หรือไม่? ยังไม่ได้รับการยืนยันว่าซิงค์แล้ว',
 'Work progress, replacement checks and quality actions from the latest saved records.':'ความคืบหน้างาน การตรวจสอบการเปลี่ยน และงานคุณภาพจากข้อมูลล่าสุด',
 'Reported work and matched replacement checks (%)':'ความคืบหน้างานและการเปลี่ยนครบตามแผน (%)',
 'Replacement checks and shared quality actions remain visible alongside work progress.':'ดูผลการเปลี่ยนและปัญหาคุณภาพที่แบ่งปันควบคู่กับความคืบหน้า',
 'Live shared workspace':'พื้นที่ทำงานร่วมกัน',
 'Start your first project':'เริ่มโครงการแรกของคุณ',
 'No projects shared yet':'ยังไม่มีโครงการที่แบ่งปัน',
 'The team lead can make a project visible to the customer role.':'หัวหน้าทีมสามารถกำหนดให้ลูกค้าเห็นโครงการได้',
 'Create a project and select the machine exports to bring in ordered parts.':'สร้างโครงการและเลือกไฟล์เครื่องจักรเพื่อนำเข้าอะไหล่ที่สั่งซื้อ',
 'Read-only customer view. Part photos open from the Photo button.':'มุมมองลูกค้าแบบอ่านอย่างเดียว ดูรูปอะไหล่ได้จากปุ่มรูปภาพ',
 'Track each ordered part through replacement and overhaul work. Record the replacement result in Work record. Filled source details stay protected. * Required fields are marked.':'ติดตามอะไหล่แต่ละรายการระหว่างเปลี่ยนและโอเวอร์ฮอล บันทึกผลในช่องบันทึกงาน ข้อมูลต้นฉบับที่มีค่าแล้วจะป้องกันการแก้ไข ช่องที่บังคับมีเครื่องหมาย *',
 'This project is finished and read-only. The team lead can reopen it in Project settings.':'โครงการปิดแล้วและอ่านได้อย่างเดียว หัวหน้าทีมเปิดใหม่ได้ในตั้งค่าโครงการ',
 'Required · Qty replaced is required when status is Done. Existing receipt quantities are retained separately and do not count as replaced. Grey fields are protected because they already contain part information. Blank details can be filled once. Replaced quantity, status and comments stay editable.':'ช่องบังคับ · ต้องระบุจำนวนที่เปลี่ยนเมื่อเลือกเสร็จแล้ว จำนวนรับเดิมเก็บแยกและไม่นับเป็นจำนวนเปลี่ยน ช่องสีเทาที่มีข้อมูลแล้วจะป้องกันการแก้ไข ช่องว่างเติมได้หนึ่งครั้ง จำนวนเปลี่ยน สถานะ และความเห็นยังแก้ไขได้',
 'Required':'จำเป็นต้องกรอก',
 'Use these files to investigate over-receipts or unexpected parts. They are reference backups and do not update checklist quantities. Customers and engineers with limited machine access cannot download originals.':'ใช้ไฟล์ต้นฉบับตรวจสอบจำนวนรับเกินหรืออะไหล่ที่ไม่คาดไว้ ไฟล์สำรองจะไม่เปลี่ยนจำนวนในรายการตรวจสอบ ลูกค้าและวิศวกรที่จำกัดสิทธิ์เครื่องจักรดาวน์โหลดต้นฉบับไม่ได้',
 'Suspected immediate safety, product contamination or major equipment damage risk. Stop affected work and contact the Team Lead immediately.':'สงสัยว่ามีความเสี่ยงทันทีต่อความปลอดภัย การปนเปื้อน หรือความเสียหายรุนแรง ให้หยุดงานที่เกี่ยวข้องและติดต่อหัวหน้าทีมทันที',
 'Prevents required work or restart, or has a serious quality impact with no acceptable workaround. Escalate promptly.':'ขัดขวางงานที่จำเป็นหรือการเริ่มเดินเครื่อง หรือกระทบคุณภาพอย่างรุนแรงโดยไม่มีวิธีทดแทนที่ยอมรับได้ ให้แจ้งผู้รับผิดชอบโดยเร็ว',
 'Affects performance, delivery or quality, but a controlled workaround exists. Plan corrective action with the Team Lead.':'กระทบสมรรถนะ การส่งมอบ หรือคุณภาพ แต่มีวิธีรับมือที่ควบคุมได้ ให้วางแผนแก้ไขร่วมกับหัวหน้าทีม',
 'Minor cosmetic, documentation or non-functional concern with no current safety or operating impact. Record and follow up.':'ปัญหารูปลักษณ์ เอกสาร หรือส่วนที่ไม่กระทบการทำงาน ซึ่งยังไม่กระทบความปลอดภัยหรือการเดินเครื่อง ให้บันทึกและติดตาม',
 'Each role has a distinct password. The Engineer role password supports legacy accounts until an individual password is assigned. Names are recorded with each save.':'แต่ละบทบาทมีรหัสต่างกัน รหัสวิศวกรแบบเดิมใช้ได้จนกว่าจะกำหนดรหัสส่วนบุคคล ชื่อผู้ใช้จะบันทึกกับการบันทึกทุกครั้ง',
 'Engineer account saved. Passwords are stored as protected hashes.':'บันทึกบัญชีวิศวกรแล้ว รหัสผ่านเก็บเป็นค่าแฮชที่ป้องกันไว้',
 'Engineer access removed.':'ลบสิทธิ์วิศวกรแล้ว',
 'Role password changed.':'เปลี่ยนรหัสผ่านตามบทบาทแล้ว',
 'Password changed. Existing sessions for that role have been signed out.':'เปลี่ยนรหัสผ่านแล้ว อุปกรณ์ของบทบาทนี้ออกจากระบบแล้ว',
 'Team lead password changed. Sign in again.':'เปลี่ยนรหัสหัวหน้าทีมแล้ว กรุณาเข้าสู่ระบบใหม่',
 'All projects - project access':'ทุกโครงการ - สิทธิ์โครงการ',
 'All machines - machine access':'ทุกเครื่องจักร - สิทธิ์เครื่องจักร',
 'project access':'สิทธิ์โครงการ',
 'machine access':'สิทธิ์เครื่องจักร',
 'selected project(s)':'โครงการที่เลือก',
 'selected machine(s)':'เครื่องจักรที่เลือก',
 'Device save ·':'รายการบนอุปกรณ์ ·',
 'pending:':'รอซิงค์:',
 'Device values:':'ค่าบนอุปกรณ์:',
 'Qty replaced':'จำนวนที่เปลี่ยน',
 'Saved':'บันทึกเมื่อ',
 'Preparing your overhaul report...':'กำลังเตรียมรายงานโอเวอร์ฮอล...',
 'Report opened. Choose Print / Save PDF in the report, then Save as PDF or your printer.':'เปิดรายงานแล้ว เลือกพิมพ์ / บันทึก PDF ในรายงาน แล้วเลือกบันทึกเป็น PDF หรือเครื่องพิมพ์',
 'Photo saved and shared with project viewers.':'บันทึกรูปและให้ผู้มีสิทธิ์ในโครงการดูได้แล้ว',
 'Issue saved to the shared workspace.':'บันทึกปัญหาลงระบบกลางแล้ว',
 'Project permanently deleted.':'ลบโครงการถาวรแล้ว',
 'New customer password':'รหัสผ่านลูกค้าใหม่',
 'Checking configuration…':'กำลังตรวจสอบการตั้งค่า…',
 'Enable':'เปิดใช้งาน',
 'Disable':'ปิดใช้งาน',
 'Access disabled':'ปิดใช้งานบัญชี',
 'Uploaded':'อัปโหลดแล้ว',
 'New photo':'รูปภาพใหม่',
 'Save photo':'บันทึกรูปภาพ',
 'No photo selected.':'ยังไม่ได้เลือกรูปภาพ',
 'Upload failed.':'อัปโหลดไม่สำเร็จ',
 'Close':'ปิด',
 'Machine, category, material, description and Order no. are required.':'ต้องกรอกเครื่องจักร หมวด รหัสอะไหล่ รายละเอียด และเลขที่ใบสั่งซื้อ',
 'Choose valid project dates.':'กรุณาเลือกวันที่โครงการให้ถูกต้อง',
 'Project duration must be between 1 and 366 days.':'ระยะเวลาโครงการต้องอยู่ระหว่าง 1 ถึง 366 วัน',
 'Choose at least one project or All projects.':'เลือกอย่างน้อยหนึ่งโครงการ หรือทุกโครงการ',
 'Choose at least one machine or All machines.':'เลือกอย่างน้อยหนึ่งเครื่องจักร หรือทุกเครื่องจักร',
 'That engineer username already exists.':'มีชื่อผู้ใช้วิศวกรนี้แล้ว',
 'Engineer username not found.':'ไม่พบชื่อผู้ใช้วิศวกร',
 'Enter the username without K.; the prefix is displayed automatically.':'กรอกชื่อโดยไม่ต้องใส่ K. ระบบจะแสดงคำนำหน้าอัตโนมัติ',
 'Choose a valid issue type, severity and status.':'เลือกประเภทปัญหา ระดับความรุนแรง และสถานะให้ถูกต้อง',
 'Explain what the engineer needs to change.':'กรุณาอธิบายสิ่งที่วิศวกรต้องแก้ไข',
 'Add a customer summary before sharing an issue.':'กรอกสรุปสำหรับลูกค้าก่อนแบ่งปันปัญหา',
 'Your page session changed. Refresh and try again.':'เซสชันหน้าเว็บเปลี่ยน กรุณารีเฟรชแล้วลองใหม่',
 'The device queue is full. Connect and sync before saving more changes.':'รายการบนอุปกรณ์เต็ม กรุณาเชื่อมต่อและซิงค์ก่อนบันทึกเพิ่ม',
 'Open the project first.':'กรุณาเปิดโครงการก่อน',
 'Open the part again before saving.':'กรุณาเปิดรายการอะไหล่อีกครั้งก่อนบันทึก',
 'The part is no longer available to this account. Keep or download the device save.':'บัญชีนี้ไม่สามารถเข้าถึงอะไหล่นี้แล้ว กรุณาเก็บหรือดาวน์โหลดรายการบนอุปกรณ์',
 'Ask the Team Lead to reopen this project before applying the saved changes.':'กรุณาให้หัวหน้าทีมเปิดโครงการอีกครั้งก่อนใช้ข้อมูลที่บันทึกไว้',
 'pending device saves':'รายการบนอุปกรณ์ที่รอซิงค์',
 'Shared data':'ข้อมูลร่วมกัน',
 'Select a part':'เลือกอะไหล่',
 'Follow-up':'ติดตามงาน',
 'Team Lead approval':'การอนุมัติของหัวหน้าทีม',
 'The report page could not load. Please try again.':'โหลดหน้ารายงานไม่สำเร็จ กรุณาลองใหม่',
 'Allow pop-ups for this site, then try Print / Save PDF again.':'อนุญาตหน้าต่างป๊อปอัปของเว็บไซต์นี้ แล้วลองพิมพ์ / บันทึก PDF อีกครั้ง',
});
Object.assign(TH,{
  "Executive dashboard": "ภาพรวมสำหรับผู้บริหาร",
  "The workspace is temporarily unavailable. Try again shortly.": "ระบบไม่พร้อมใช้งานชั่วคราว กรุณาลองอีกครั้งในสักครู่",
  "The workspace returned an unexpected response. Try again.": "ระบบตอบกลับไม่สมบูรณ์ กรุณาลองอีกครั้ง",
  "The workspace could not load.": "ไม่สามารถโหลดพื้นที่ทำงานได้",
  "Discard unsaved replacement changes?": "ต้องการยกเลิกการแก้ไขรายการเปลี่ยนอะไหล่ที่ยังไม่บันทึกหรือไม่?",
  "Reopen the project before adding or removing machines. Machine types can still be corrected.": "เปิดโครงการอีกครั้งก่อนเพิ่มหรือนำเครื่องจักรออก โดยยังสามารถแก้ไขประเภทเครื่องจักรได้",
  "Each visit has its own checklist, and dates. Open the correct visit before recording work.": "งานบริการแต่ละครั้งมีเช็กลิสต์และช่วงวันที่แยกกัน กรุณาเปิดงานบริการให้ถูกต้องก่อนบันทึก",
  "Shared work comment:": "บันทึกงานที่แบ่งปัน:",
  "No shared quality actions": "ยังไม่มีงานแก้ไขคุณภาพที่แบ่งปัน",
  "No part issues reported": "ยังไม่มีการแจ้งปัญหาอะไหล่",
  "Approved quality updates will appear here.": "ความคืบหน้างานคุณภาพที่อนุมัติแล้วจะแสดงที่นี่",
  "Report a part issue and link it to any imported part.": "แจ้งปัญหาอะไหล่และเชื่อมโยงกับรายการอะไหล่ที่นำเข้า",
  "This project is shared with customers. Saved quantities, work statuses and photos selected for sharing can be seen by assigned customer companies.": "โครงการนี้เปิดให้ลูกค้าเข้าถึง บริษัทลูกค้าที่ได้รับสิทธิ์จะเห็นจำนวนที่บันทึก สถานะงาน และภาพที่เลือกแบ่งปัน",
  "This project is internal. Customers cannot see it until the Administration enables customer access in Project settings.": "โครงการนี้ใช้ภายใน ลูกค้าจะยังไม่เห็นจนกว่าผู้ดูแลระบบจะเปิดสิทธิ์ในการตั้งค่าโครงการ",
  "Continuing discards unsaved replacement changes.": "หากดำเนินการต่อ การแก้ไขรายการเปลี่ยนอะไหล่ที่ยังไม่บันทึกจะถูกยกเลิก",
  "Review your saved checklist before leaving. Engineer issue comments and photos require separate Administration review and sharing. Customers see issue status without internal details.": "ตรวจสอบเช็กลิสต์ที่บันทึกก่อนออกจากหน้า ความเห็นและภาพปัญหาของวิศวกรต้องให้ผู้ดูแลระบบตรวจและอนุญาตแบ่งปันแยกต่างหาก ลูกค้าจะเห็นสถานะปัญหาโดยไม่เห็นรายละเอียดภายใน",
  "Checklist created; original Excel files backed up without filtering.": "สร้างเช็กลิสต์แล้ว และสำรองไฟล์ Excel ต้นฉบับครบถ้วนโดยไม่กรองรายการ",
  "Awaiting Administration approval": "รอผู้ดูแลระบบอนุมัติ",
  "Engineer response requested": "รอข้อมูลเพิ่มเติมจากวิศวกร",
  "Recover admin access": "กู้คืนสิทธิ์ผู้ดูแลระบบ",
  "Set up your team workspace": "ตั้งค่าพื้นที่ทำงานของทีม",
  "Use one of the offline recovery codes saved by the team lead.": "ใช้รหัสกู้คืนที่หัวหน้าทีมเก็บไว้หนึ่งรหัส",
  "The owner setup key is required once. Create three distinct passwords.": "ใช้รหัสตั้งค่าของเจ้าของระบบครั้งแรก แล้วสร้างรหัสผ่านสำหรับทั้งสามบทบาทให้แตกต่างกัน",
  "Administration username is always admin.": "ชื่อผู้ใช้ของผู้ดูแลระบบคือ admin เสมอ",
  "Approved engineer username": "ชื่อผู้ใช้วิศวกรที่ได้รับอนุญาต",
  "Save role passwords": "บันทึกรหัสผ่านแต่ละบทบาท",
  "No engineer names match.": "ไม่พบชื่อวิศวกรที่ตรงกับคำค้น",
  "Insert optional photo": "แทรกรูปภาพ (ไม่บังคับ)",
  "Searching all imported parts…": "กำลังค้นหาอะไหล่ทั้งหมดที่นำเข้า…",
  "Add more issue photos (optional)": "เพิ่มรูปภาพปัญหา (ไม่บังคับ)",
  "Add issue photos (optional)": "แนบรูปภาพปัญหา (ไม่บังคับ)",
  "Finish this project": "ปิดโครงการ",
  "Reopen this project": "เปิดโครงการอีกครั้ง",
  "Reopening enables engineering edits. Final export becomes available again after finishing.": "เมื่อเปิดโครงการอีกครั้ง วิศวกรจะแก้ไขข้อมูลได้ และจะส่งออกฉบับสมบูรณ์ได้อีกครั้งหลังปิดโครงการ",
  "Finish the project and unlock final Excel export?": "ต้องการปิดโครงการและเปิดให้ส่งออก Excel ฉบับสมบูรณ์หรือไม่?",
  "Reopen this project for editing?": "ต้องการเปิดโครงการอีกครั้งเพื่อแก้ไขหรือไม่?",
  "Combined engineer task scores from Note and Meeting. Achieved progress never decreases.": "รวมคะแนนงานของวิศวกรจากหน้าบันทึกและการประชุม โดยคงค่าความคืบหน้าสูงสุดที่ทำได้",
  "Add engineer tasks to report machine progress.": "เพิ่มงานของวิศวกรเพื่อรายงานความคืบหน้าเครื่องจักร",
  "Highest achieved score retained.": "คงคะแนนสูงสุดที่ทำได้",
  "Work completed and replacements matched. Select a machine to view its parts.": "งานเสร็จและยอดเปลี่ยนอะไหล่ตรงกัน เลือกเครื่องจักรเพื่อดูรายการอะไหล่",
  "Ordered parts by work status. Select a machine to open its checklist.": "รายการอะไหล่ที่สั่งซื้อแยกตามสถานะงาน เลือกเครื่องจักรเพื่อเปิดเช็กลิสต์",
  "No checklist parts to chart.": "ยังไม่มีรายการอะไหล่ในเช็กลิสต์สำหรับสร้างกราฟ",
  "Could not create the report. Try again.": "สร้างรายงานไม่สำเร็จ กรุณาลองอีกครั้ง",
  "Project delivery, task completion and issues across your sites.": "ติดตามการส่งมอบโครงการ ความสำเร็จของงาน และปัญหาในสถานที่ที่คุณมีสิทธิ์",
  "No projects in this period": "ไม่มีโครงการในช่วงเวลานี้",
  "Choose a different site or expand the dates.": "เลือกสถานที่อื่นหรือขยายช่วงวันที่",
  "Work progress by site": "ความคืบหน้างานแยกตามสถานที่",
  "Compare task completion and open high or critical issues. Select a site to review it.": "เปรียบเทียบงานที่เสร็จและปัญหาระดับสูงหรือวิกฤตที่ยังไม่ปิด เลือกสถานที่เพื่อตรวจสอบ",
  "Review deadlines, unfinished work and exceptions. Select a project to open its overview.": "ตรวจวันครบกำหนด งานที่ยังไม่เสร็จ และรายการผิดปกติ เลือกโครงการเพื่อเปิดภาพรวม",
  "All closed projects": "โครงการที่ปิดทั้งหมด",
  "No projects match this filter.": "ไม่พบโครงการตามเงื่อนไขที่เลือก",
  "How these figures are calculated": "วิธีคำนวณตัวเลขเหล่านี้",
  "The period includes each project whose planned dates overlap it. The dashboard shows current saved progress, even when viewing a past period.": "ช่วงเวลานี้รวมโครงการที่มีวันที่ตามแผนทับซ้อนกับช่วงที่เลือก ภาพรวมแสดงความคืบหน้าที่บันทึกล่าสุด แม้เลือกดูช่วงเวลาในอดีต",
  "Deleted issues are excluded from active counts and reports. Restoring returns their saved details and photos.": "ปัญหาที่ลบจะไม่นับในรายการปัจจุบันและรายงาน เมื่อคืนค่าจะได้รายละเอียดและภาพที่บันทึกไว้กลับมา",
  "Add machine files to selected project": "เพิ่มไฟล์เครื่องจักรในโครงการที่เลือก",
  "No machine files in this selection.": "ไม่มีไฟล์เครื่องจักรในรายการที่เลือก",
  "Export inspection Excel": "ส่งออก Excel สำหรับตรวจสอบ",
  "Manage technology choices": "จัดการตัวเลือกเทคโนโลยี",
  "Changes to a type name apply to its assignments. Historical reports retain the name recorded at that time.": "การเปลี่ยนชื่อประเภทมีผลกับรายการที่กำหนดประเภทนั้น รายงานย้อนหลังจะคงชื่อที่บันทึกไว้ในขณะนั้น",
  "Save technology choice": "บันทึกตัวเลือกเทคโนโลยี",
  "Loading task progress…": "กำลังโหลดความคืบหน้างาน…",
  "No task plans recorded.": "ยังไม่มีแผนงานที่บันทึกไว้",
  "Tasks from every authorized machine, with dated project comments.": "งานจากทุกเครื่องจักรที่คุณมีสิทธิ์ พร้อมบันทึกโครงการแยกตามวันที่",
  "Internal project comment": "บันทึกภายในโครงการ",
  "Project parts issues ·": "ปัญหาอะไหล่ในโครงการ ·",
  "No parts issues reported.": "ยังไม่มีการแจ้งปัญหาอะไหล่",
  "All project parts recommendations": "ข้อเสนอแนะอะไหล่ทั้งหมดในโครงการ",
  "Recommended quantity:": "จำนวนที่แนะนำ:",
  "No recommended parts yet.": "ยังไม่มีรายการอะไหล่ที่แนะนำ",
  "Load more recommendations": "โหลดข้อเสนอแนะเพิ่มเติม",
  "REPLACEMENT DIFFERENCE": "ผลต่างจำนวนเปลี่ยนอะไหล่",
  "Could not prepare the PDF. Try again.": "จัดเตรียม PDF ไม่สำเร็จ กรุณาลองอีกครั้ง",
  "Verified history starts:": "ประวัติที่ตรวจสอบได้เริ่มตั้งแต่:",
  "Choose Outlook, Gmail, or another email app. Add the recipient there and review before sending.": "เลือก Outlook, Gmail หรือแอปอีเมลอื่น ระบุผู้รับและตรวจสอบเนื้อหาก่อนส่ง",
  "Open an email draft with the PDF attached, or download the PDF to attach in webmail.": "เปิดอีเมลฉบับร่างพร้อมแนบ PDF หรือดาวน์โหลด PDF เพื่อแนบในเว็บเมล",
  "No active projects in the selected sites.": "ไม่มีโครงการที่กำลังดำเนินการในสถานที่ที่เลือก",
  "Choose a project to work on, or investigate a machine across its service visits.": "เลือกโครงการเพื่อทำงาน หรือค้นประวัติเครื่องจักรจากงานบริการแต่ละครั้ง",
  "Organize service projects and machine history by customer site.": "จัดระเบียบโครงการบริการและประวัติเครื่องจักรแยกตามสถานที่ลูกค้า",
  "Only empty sites can be deleted. Project records and files are preserved.": "ลบได้เฉพาะสถานที่ที่ไม่มีโครงการ โดยเก็บบันทึกโครงการและไฟล์ไว้"
});
// Staffing and role workflow copy. Stored names, identifiers and notes are not translated.
Object.assign(TH,{
  "Save": "บันทึก",
  "Project updates": "ความคืบหน้าโครงการ",
  "My Actions": "งานที่ต้องดำเนินการ",
  "Manpower Plan": "แผนกำลังคน",
  "My Shift Schedule": "ตารางปฏิบัติงานของฉัน",
  "Manpower plan saved.": "บันทึกแผนกำลังคนแล้ว",
  "Assign engineers to machine positions and plan their dates.": "มอบหมายวิศวกรประจำตำแหน่งเครื่องจักรและกำหนดวันปฏิบัติงาน",
  "See your positions and record the dates you worked.": "ตรวจสอบตำแหน่งที่ได้รับมอบหมายและบันทึกวันที่ปฏิบัติงานจริง",
  "Export project CSV": "ส่งออกข้อมูลโครงการเป็น CSV",
  "Loading manpower plan…": "กำลังโหลดแผนกำลังคน…",
  "Add a machine to plan staffing.": "เพิ่มเครื่องจักรก่อนจัดทำแผนกำลังคน",
  "Add position": "เพิ่มตำแหน่ง",
  "Assign engineer": "มอบหมายวิศวกร",
  "Set staffing target": "กำหนดจำนวนคนที่ต้องการ",
  "Refresh": "รีเฟรช",
  "Staffing editor": "จัดการแผนกำลังคน",
  "Staffing target": "จำนวนคนที่ต้องการ",
  "Record actual dates": "บันทึกวันปฏิบัติงานจริง",
  "Edit engineer assignment": "แก้ไขการมอบหมายวิศวกร",
  "Position prefix": "อักษรนำหน้ารหัสตำแหน่ง",
  "Position": "ตำแหน่ง",
  "Select engineer from Settings": "เลือกวิศวกรจากบัญชีที่ตั้งค่าไว้",
  "No engineer accounts have access to this machine.": "ยังไม่มีบัญชีวิศวกรที่มีสิทธิ์เข้าถึงเครื่องจักรนี้",
  "Open engineer settings": "เปิดการตั้งค่าบัญชีวิศวกร",
  "Technicians required per day": "จำนวนผู้ปฏิบัติงานที่ต้องการต่อวัน",
  "Actual work note": "บันทึกการปฏิบัติงานจริง",
  "Handover note": "บันทึกส่งต่องาน",
  "Edit actual": "แก้ไขข้อมูลปฏิบัติงานจริง",
  "Record actual": "บันทึกข้อมูลปฏิบัติงานจริง",
  "Remove assignment": "ลบการมอบหมาย",
  "Remove empty position": "ลบตำแหน่งที่ยังไม่มีผู้รับผิดชอบ",
  "Clear actual dates": "ล้างวันปฏิบัติงานจริง",
  "Weekly manpower plan": "แผนกำลังคนรายสัปดาห์",
  "Previous week": "สัปดาห์ก่อน",
  "Next week": "สัปดาห์ถัดไป",
  "Weekly staffing for all machines": "แผนกำลังคนรายสัปดาห์ของทุกเครื่องจักร",
  "Outside project": "นอกช่วงโครงการ",
  "Machine and engineer key": "คำอธิบายเครื่องจักรและวิศวกร",
  "Handovers": "การส่งต่องาน",
  "Go to handover date": "ไปยังวันส่งต่องาน",
  "Review machine work": "ตรวจสอบงานของเครื่องจักร",
  "Staffing summary": "สรุปกำลังคน",
  "Work summary": "สรุปการปฏิบัติงาน",
  "planned person-days ·": "คน-วันตามแผน ·",
  "recorded actual person-days ·": "คน-วันที่บันทึกปฏิบัติงานจริง ·",
  "actual records": "รายการที่บันทึกผลจริง",
  "Target:": "จำนวนที่ต้องการ:",
  "per day ·": "คนต่อวัน ·",
  "Edit target": "แก้ไขจำนวนคนที่ต้องการ",
  "Remove target": "ลบจำนวนคนที่กำหนด",
  "Remove this assignment?": "ต้องการลบการมอบหมายนี้หรือไม่?",
  "Clear these actual dates?": "ต้องการล้างวันปฏิบัติงานจริงเหล่านี้หรือไม่?",
  "Remove this staffing target?": "ต้องการลบจำนวนคนที่กำหนดนี้หรือไม่?",
  "Active engineer account": "บัญชีวิศวกรที่กำลังใช้งาน",
  "Browse matching parts": "ดูอะไหล่ที่ตรงกับเงื่อนไข",
  "Material, description, order no. or position…": "รหัสอะไหล่ รายละเอียด เลขที่ใบสั่งซื้อ หรือตำแหน่ง…",
  "Queue": "รายการรอดำเนินการ",
  "matching records": "รายการที่ตรงกับเงื่อนไข",
  "parts": "รายการอะไหล่",
  "Carryover ·": "งานค้างที่ให้ดำเนินการต่อ ·",
  "open part records ·": "รายการอะไหล่ที่ยังไม่เสร็จ ·",
  "open catalogue issues": "ปัญหาในรายการอะไหล่ที่ยังไม่ปิด",
  "checklist save(s) pending on this account. Sync before closeout.": "รายการเช็กลิสต์ในบัญชีนี้รอซิงค์ กรุณาซิงค์ก่อนปิดงาน",
  "· Pos.": "· ตำแหน่ง",
  "· Day": "· วันที่",
  "Mon": "จ.",
  "Tue": "อ.",
  "Wed": "พ.",
  "Thu": "พฤ.",
  "Fri": "ศ.",
  "Sat": "ส.",
  "Sun": "อา."
});
for(const key of Object.keys(TH)) TH[key]=TH[key].replaceAll("Team Lead", "หัวหน้าทีม").replaceAll("Engineer", "วิศวกร").replaceAll("Customer", "ลูกค้า");
for(const [key,value]of Object.entries(TH))if(key.includes('Team Lead')||key.includes('TEAM LEAD'))TH[key.replaceAll('Team Lead','Administration').replaceAll('TEAM LEAD','ADMINISTRATION')]=value;
TH.Administration='ผู้ดูแลระบบ';TH.ADMINISTRATION='ผู้ดูแลระบบ';
const patterns=[
 [/^(\d{2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?: – (\d{2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec))?$/,m=>{const months={Jan:'ม.ค.',Feb:'ก.พ.',Mar:'มี.ค.',Apr:'เม.ย.',May:'พ.ค.',Jun:'มิ.ย.',Jul:'ก.ค.',Aug:'ส.ค.',Sep:'ก.ย.',Oct:'ต.ค.',Nov:'พ.ย.',Dec:'ธ.ค.'};return `${m[1]} ${months[m[2]]}${m[3]?` – ${m[3]} ${months[m[4]]}`:''}`;}],
 [/^· (\d+) understaffed days$/,m=>`· ${m[1]} วันที่กำลังคนไม่เพียงพอ`],
 [/^Remove ([A-Z]{1,4}\d+)\?$/,m=>`ต้องการลบตำแหน่ง ${m[1]} หรือไม่?`],
 [/^Restore (.+) to this project\? Its saved records will return\.$/,m=>`คืนค่า ${m[1]} เข้าโครงการนี้หรือไม่? ข้อมูลที่บันทึกไว้จะกลับมา`],
 [/^Remove (.+) from this project\? Parts and linked issues will be hidden from the checklist and reports\. Records and photos are retained for restoration\.$/,m=>`นำ ${m[1]} ออกจากโครงการนี้หรือไม่? อะไหล่และปัญหาที่เชื่อมโยงจะถูกซ่อนจากเช็กลิสต์และรายงาน โดยเก็บข้อมูลและภาพไว้เพื่อคืนค่า`],
 [/^(\d+) selected project\(s\)$/,m=>`เลือก ${m[1]} โครงการ`],
 [/^(\d+) selected machine\(s\)$/,m=>`เลือก ${m[1]} เครื่องจักร`],
 [/^Online · (\d+)$/,m=>`ออนไลน์ · ${m[1]}`],
 [/^Photo (\d+)$/,m=>`ภาพที่ ${m[1]}`],
 [/^Type (.+) to remove company access\.$/,m=>`พิมพ์ ${m[1]} เพื่อลบสิทธิ์บริษัท`],
 [/^Type (.+) to remove access\. Past work history stays unchanged\.$/,m=>`พิมพ์ ${m[1]} เพื่อลบสิทธิ์ ประวัติงานเดิมยังคงอยู่`],
 [/^(\d[\d,]*) done · (\d[\d,]*) remaining$/,m=>`${m[1]} รายการเสร็จ · ${m[2]} รายการคงเหลือ`],
 [/^(\d+) device save\(s\) pending$/,m=>`${m[1]} รายการบนอุปกรณ์รอซิงค์`],
 [/^(\d+) device save\(s\) synced to the shared workspace\.$/,m=>`ซิงค์ ${m[1]} รายการลงระบบกลางแล้ว`],
 [/^Page (\d+)$/,m=>`หน้า ${m[1]}`],
 [/^Page (\d+) of (\d+)$/,m=>`หน้า ${m[1]} จาก ${m[2]}`],
 [/^Show all (\d+) actions$/,m=>`แสดงงานทั้งหมด ${m[1]} รายการ`],
 [/^(\d+) days, inclusive$/,m=>`${m[1]} วัน รวมวันเริ่มต้นและวันสิ้นสุด`],
 [/^(\d+) days$/,m=>`${m[1]} วัน`],
 [/^(\d[\d,]*) ordered parts$/,m=>`${m[1]} รายการอะไหล่ที่สั่งซื้อ`],
 [/^(\d[\d,]*) ordered parts ready to import$/,m=>`พร้อมนำเข้าอะไหล่ ${m[1]} รายการ`],
 [/^(\d+) selected project\(s\) - project access$/,m=>`เลือก ${m[1]} โครงการ - สิทธิ์โครงการ`],
 [/^(\d+) selected machine\(s\) - machine access$/,m=>`เลือก ${m[1]} เครื่องจักร - สิทธิ์เครื่องจักร`],
 [/^(\d+) unused recovery codes available\.$/,m=>`มีรหัสกู้คืนที่ยังไม่ใช้ ${m[1]} รหัส`],
 [/^(\d+) issue submission\(s\) await your review\. Open Issue approvals in the sidebar\.$/,m=>`มีรายงาน ${m[1]} รายการรอพิจารณา เปิดหน้าอนุมัติรายงานปัญหา`],
 [/^(\d+) remaining · (\d+) above planned quantity$/,m=>`${m[1]} รายการยังเปลี่ยนไม่ครบ · ${m[2]} รายการเกินแผน`],
 [/^(\d+) of (\d+) known expected quantities$/,m=>`${m[1]} จาก ${m[2]} รายการที่ทราบจำนวนตามแผน`],
 ];
export function thaiText(text){const key=String(text).trim();if(!key||!/[A-Za-z]/.test(key))return text;let out=TH[key];if(!out){for(const [re,fn] of patterns){const match=key.match(re);if(match){out=fn(match);break;}}}if(!out)return text;return text.slice(0,text.indexOf(key))+out+text.slice(text.indexOf(key)+key.length);}

Object.assign(TH,{
 'engineer':'วิศวกร','engineers':'วิศวกร','Machine files':'ไฟล์เครื่องจักร',
 'Issue status':'สถานะปัญหา','Priority':'ลำดับความสำคัญ','Part details':'รายละเอียดอะไหล่',
 'Update part issue':'อัปเดตปัญหาอะไหล่','Issue photo':'รูปภาพปัญหา','Part photo':'รูปภาพอะไหล่',
 'Add another photo':'เพิ่มรูปภาพอีกภาพ','Last changed':'แก้ไขล่าสุด','No task plan':'ยังไม่มีแผนงาน',
 'Open part':'เปิดรายการอะไหล่','Open issue':'เปิดรายการปัญหา','File':'ไฟล์','Size':'ขนาด',
 'Shared':'แบ่งปันแล้ว','Internal':'ภายใน','stored part lines':'รายการอะไหล่ที่จัดเก็บ',
 'parts complete':'รายการอะไหล่เสร็จแล้ว','shared quality actions':'งานแก้ไขคุณภาพที่แบ่งปัน',
 'part issues':'ปัญหาอะไหล่','unfinished parts':'รายการอะไหล่ที่ยังไม่เสร็จ',
});

Object.assign(TH,{"Choose a service visit to review work, parts and handovers.": "เลือกงานบริการเพื่อตรวจงาน อะไหล่ และการส่งมอบ", "Search project or machine": "ค้นหาโครงการหรือเครื่องจักร", "Search project or machine…": "ค้นหาโครงการหรือเครื่องจักร…", "All statuses": "ทุกสถานะ", "Project status": "สถานะโครงการ", "Project layout": "รูปแบบรายการโครงการ", "List view": "มุมมองรายการ", "Grid view": "มุมมองตารางการ์ด", "Service dates": "ช่วงวันบริการ", "Customer access": "สิทธิ์ลูกค้า", "Action": "การดำเนินการ", "Selected project": "โครงการที่เลือก", "View machine history": "ดูประวัติเครื่องจักร", "Open project": "เปิดโครงการ", "No matching projects": "ไม่พบโครงการตามเงื่อนไข", "Try another search, year or status.": "ลองเปลี่ยนคำค้น ปี หรือสถานะ", "Clear filters": "ล้างตัวกรอง", "Previous project page": "หน้าโครงการก่อน", "Next project page": "หน้าโครงการถัดไป", "Service visit": "งานบริการ", "machines": "เครื่องจักร", "projects": "โครงการ", "active": "กำลังดำเนินการ", "finished": "เสร็จแล้ว", "Open a project to access its work tools, checklist and issues.": "เปิดโครงการเพื่อใช้งานเมนูงาน เช็กลิสต์ และปัญหา", "Local theme preview · synthetic data only": "เว็บทดลองธีมในเครื่อง · ใช้ข้อมูลจำลองเท่านั้น"});

// Full CF-01/02 guide and closeout exception interface.
Object.assign(TH,{
 "Full service flow (CF-01 / CF-02)": "ขั้นตอนงานบริการทั้งหมด (CF-01 / CF-02)",
 "Show or hide all 19 steps": "แสดงหรือซ่อนขั้นตอนทั้งหมด 19 ขั้น",
 "Use the branches for your case. Not every part needs every step. The guide stays available on all project pages.": "เลือกเส้นทางตามกรณีของงาน ไม่จำเป็นต้องทำทุกขั้นสำหรับอะไหล่ทุกรายการ เปิดคู่มือนี้ได้จากทุกหน้าในโครงการ",
 "Record actual work": "บันทึกผลการทำงานจริง",
 "Confirm machine and order position. Save quantity, status, explanation and evidence.": "ยืนยันเครื่องจักรและตำแหน่งในใบสั่งซื้อ แล้วบันทึกจำนวน สถานะ คำอธิบาย และหลักฐาน",
 "Work complete?": "งานเสร็จแล้วหรือไม่?",
 "Decide whether the recorded work is complete.": "ประเมินว่างานที่บันทึกเสร็จสมบูรณ์แล้วหรือยัง",
 "Review saved result": "ทบทวนผลที่บันทึก",
 "Check the actual result and any variance with its source.": "ตรวจผลจริงและรายการที่ต่างจากแผนโดยเทียบกับข้อมูลต้นทาง",
 "Correct or continue to CF-02 when ready": "แก้ไขข้อมูล หรือไป CF-02 เมื่อพร้อม",
 "Can work continue?": "ทำงานต่อได้หรือไม่?",
 "Decide under the applicable service procedure.": "ประเมินตามขั้นตอนบริการที่ใช้กับงานนี้",
 "Record blocker": "บันทึกสาเหตุที่ทำให้งานติดขัด",
 "Link the problem to the affected part and describe what prevents progress.": "เชื่อมปัญหากับอะไหล่ที่ได้รับผลกระทบ และอธิบายสาเหตุที่ทำงานต่อไม่ได้",
 "Review blocker": "ทบทวนปัญหาที่ทำให้งานติดขัด",
 "Review impact, information and responsibility.": "ตรวจผลกระทบ ข้อมูลประกอบ และผู้รับผิดชอบ",
 "Customer delivery needed?": "ต้องให้ลูกค้าส่งอะไหล่หรือไม่?",
 "Choose customer delivery or an internal follow-up route.": "เลือกเส้นทางให้ลูกค้าส่งอะไหล่ หรือมอบหมายการติดตามภายใน",
 "Share reviewed request": "เผยแพร่คำขอที่ตรวจทานแล้ว",
 "Choose customer-safe information; internal approval and publication are separate.": "เลือกเฉพาะข้อมูลที่อนุญาตให้ลูกค้าเห็น การอนุมัติภายในและการเผยแพร่เป็นคนละขั้นตอน",
 "Record delivery": "บันทึกการส่งมอบอะไหล่",
 "Record the quantity actually sent, including partial delivery.": "บันทึกจำนวนที่ส่งจริง รวมถึงกรณีส่งบางส่วน",
 "Delivery is not installation · Next: 10": "การส่งมอบยังไม่ใช่การติดตั้ง · ถัดไป: 10",
 "Resume and record work": "กลับไปทำงานและบันทึกผล",
 "Check the delivered parts, continue work and record the installation result.": "ตรวจอะไหล่ที่ส่งมอบ ทำงานต่อ และบันทึกผลการติดตั้ง",
 "Review 02 or continue to CF-02 when applicable": "ทบทวนขั้น 02 หรือไป CF-02 ตามกรณีของงาน",
 "Review unfinished work": "ทบทวนงานที่ยังไม่เสร็จ",
 "Identify remaining work and the context needed by the next person.": "ระบุงานค้างและข้อมูลที่ผู้รับช่วงงานต้องทราบ",
 "Change shift or owner?": "ต้องเปลี่ยนกะหรือผู้รับผิดชอบหรือไม่?",
 "Check whether another engineer needs to take responsibility.": "ตรวจว่าต้องให้วิศวกรอีกคนรับช่วงงานหรือไม่",
 "Send and accept handover": "ส่งต่องานและยืนยันรับช่วง",
 "Send instructions to the named account; the recipient reviews and accepts.": "ส่งคำแนะนำให้บัญชีผู้รับที่ระบุ ผู้รับทบทวนและยืนยันรับช่วงงาน",
 "Review closeout": "ทบทวนความพร้อมก่อนปิดงาน",
 "Review parts, issues, pending device saves and handovers.": "ตรวจรายการอะไหล่ ปัญหา ข้อมูลในอุปกรณ์ที่รอซิงก์ และการส่งต่องาน",
 "Ready to close?": "พร้อมปิดรอบงานหรือไม่?",
 "Apply the project closeout checks.": "ตรวจตามเกณฑ์การปิดโครงการ",
 "Resolve rejected item": "แก้ไขรายการที่ไม่ผ่านเกณฑ์",
 "Resolve the item or record permitted carryover under the service rules.": "แก้ไขรายการ หรือบันทึกงานยกไปทำต่อที่อนุญาตตามข้อกำหนดบริการ",
 "Return to 14": "กลับไปขั้น 14",
 "Finish the visit": "ปิดรอบงานบริการ",
 "Close normally after checks pass. An admin exception requires reauthentication and a recorded reason.": "ปิดงานตามปกติเมื่อผ่านเกณฑ์ กรณียกเว้นโดยผู้ดูแลต้องยืนยันรหัสผ่านอีกครั้งและบันทึกเหตุผล",
 "Next: 18 · Actual work stays unchanged": "ถัดไป: 18 · ผลการทำงานจริงยังคงเดิม",
 "Check and share report": "ตรวจทานและแบ่งปันรายงาน",
 "Review cutoff, text, photos, scope and any closeout exception notice.": "ตรวจวันตัดยอด ข้อความ รูปภาพ ขอบเขตรายงาน และหมายเหตุการปิดงานกรณียกเว้น",
 "Review final report": "ทบทวนรายงานสุดท้าย",
 "Review the reported status, permitted carryover and remaining follow-up.": "ทบทวนสถานะในรายงาน งานยกไปทำต่อที่อนุญาต และรายการที่ยังต้องติดตาม",
 "Report access is not formal machine acceptance": "การเข้าถึงรายงานไม่ใช่การตรวจรับเครื่องจักรอย่างเป็นทางการ",
 "Guided workflow is always on. A closeout exception does not disable checks, complete unfinished work, or certify machine acceptance.": "ขั้นตอนงานเปิดใช้งานเสมอ การปิดงานกรณียกเว้นไม่ได้ปิดการตรวจสอบ ไม่ได้ทำให้งานค้างเสร็จ และไม่ใช่การรับรองการตรวจรับเครื่องจักร",
 "Team": "ทีมงาน",
 "Responsible person": "ผู้รับผิดชอบ",
 "Yes → 03 · No → 04": "ใช่ → 03 · ไม่ใช่ → 04",
 "Yes → work and record again · No → 05": "ได้ → ทำงานและบันทึกอีกครั้ง · ไม่ได้ → 05",
 "Yes → 08 · No → assigned action, then record result": "ต้องส่ง → 08 · ไม่ต้องส่ง → ดำเนินการตามที่มอบหมาย แล้วบันทึกผล",
 "Yes → 13 · No → 14": "ต้องเปลี่ยน → 13 · ไม่ต้องเปลี่ยน → 14",
 "Next: 14 when ready": "ถัดไป: 14 เมื่อพร้อม",
 "Yes → 17 · No → 16": "พร้อม → 17 · ยังไม่พร้อม → 16",
 "Closed by admin exception.": "ปิดงานโดยผู้ดูแลเป็นกรณียกเว้น",
 "Outstanding work remains as recorded. This is not confirmation that all work is complete.": "งานค้างยังคงสถานะตามที่บันทึก ไม่ใช่การยืนยันว่างานทั้งหมดเสร็จแล้ว",
 "Admin closeout exception": "ปิดงานกรณียกเว้นโดยผู้ดูแล",
 "Close with outstanding work only when authorized. This does not resolve parts or issues, approve carryover, or certify machine acceptance. The reason and a snapshot will be recorded.": "ปิดงานทั้งที่ยังมีงานค้างเฉพาะเมื่อได้รับอนุญาต การดำเนินการนี้ไม่ปิดรายการอะไหล่หรือปัญหา ไม่อนุมัติงานยกไปทำต่อ และไม่รับรองการตรวจรับเครื่องจักร ระบบจะบันทึกเหตุผลและภาพรวมงานค้าง ณ เวลานั้น",
 "Reason for closeout exception": "เหตุผลในการปิดงานกรณียกเว้น",
 "Current admin password": "รหัสผ่านปัจจุบันของผู้ดูแล",
 "Explain why the visit must close and how the outstanding work will be followed up.": "อธิบายเหตุผลที่ต้องปิดรอบงาน และวิธีติดตามงานที่ยังค้าง",
 "Confirm closeout exception": "ยืนยันปิดงานกรณียกเว้น",
 "Sync or discard pending device saves before closing.": "ซิงก์หรือยกเลิกข้อมูลที่รอบันทึกในอุปกรณ์ก่อนปิดงาน",
 "Internal admin record. Reopening keeps this history and clears the current exception marker.": "บันทึกภายในสำหรับผู้ดูแล เมื่อเปิดงานอีกครั้ง ประวัตินี้ยังคงอยู่ แต่หมายเหตุกรณียกเว้นปัจจุบันจะถูกล้าง",
 "Outstanding work snapshot": "ภาพรวมงานค้าง ณ เวลาปิดงาน",
 "Closeout history could not load. Refresh to try again.": "โหลดประวัติการปิดงานไม่สำเร็จ กรุณารีเฟรชเพื่อลองอีกครั้ง",
 "Explain the closeout exception in 20–2,000 characters.": "ระบุเหตุผลการปิดงานกรณียกเว้น 20–2,000 ตัวอักษร",
 "Guided workflow is always enabled. An admin closeout exception requires a password and a recorded reason.": "ขั้นตอนงานเปิดใช้งานเสมอ การปิดงานกรณียกเว้นโดยผู้ดูแลต้องยืนยันรหัสผ่านและบันทึกเหตุผล",
 "Next: 01": "ถัดไป: 01",
 "Next: 02": "ถัดไป: 02",
 "Next: 03": "ถัดไป: 03",
 "Next: 04": "ถัดไป: 04",
 "Next: 05": "ถัดไป: 05",
 "Next: 06": "ถัดไป: 06",
 "Next: 07": "ถัดไป: 07",
 "Next: 08": "ถัดไป: 08",
 "Next: 09": "ถัดไป: 09",
 "Next: 10": "ถัดไป: 10",
 "Next: 11": "ถัดไป: 11",
 "Next: 12": "ถัดไป: 12",
 "Next: 13": "ถัดไป: 13",
 "Next: 14": "ถัดไป: 14",
 "Next: 15": "ถัดไป: 15",
 "Next: 16": "ถัดไป: 16",
 "Next: 17": "ถัดไป: 17",
 "Next: 18": "ถัดไป: 18",
 "Next: 19": "ถัดไป: 19"
});

// Service review: distinguish reported quantities from acceptance.
Object.assign(TH,{
 'Parts marked Done':'รายการอะไหล่ที่บันทึกว่าเสร็จแล้ว',
 'Blocked part records':'รายการอะไหล่ที่ทำงานต่อไม่ได้',
 'Review blockers in My Actions':'ตรวจงานที่ติดขัดในหน้าสิ่งที่ต้องทำ',
 'Part status, installed quantity and activity progress are separate measures. A Done entry is not formal machine acceptance.':'สถานะอะไหล่ จำนวนติดตั้ง และความคืบหน้ากิจกรรมเป็นคนละตัวชี้วัด การบันทึกว่าเสร็จแล้วไม่ใช่การตรวจรับเครื่องจักรอย่างเป็นทางการ'
});
patterns.push(
 [/^(\d+) \/ (\d+) · (\d+) not Done$/,m=>m[1]+' / '+m[2]+' · '+m[3]+' รายการยังไม่เสร็จ'],
 [/^(\d+) not recorded · (\d+) below plan · (\d+) above plan$/,m=>m[1]+' รายการยังไม่บันทึก · '+m[2]+' รายการต่ำกว่าแผน · '+m[3]+' รายการเกินแผน']
);

Object.assign(TH,{
 'Download project CSV':'ดาวน์โหลดข้อมูลโครงการ CSV',
 'How figures and CSV are calculated':'วิธีคำนวณตัวเลขและขอบเขต CSV',
 'finished projects with a recorded finish date':'โครงการที่ปิดงานและมีวันที่เสร็จบันทึกไว้',
 'Open projects and missing finish dates are excluded. Task completion counts recorded tasks; projects without a task plan are excluded.':'อัตราเสร็จตรงเวลาไม่นับโครงการที่ยังเปิดหรือไม่มีวันที่เสร็จ ส่วนความสำเร็จของกิจกรรมนับเฉพาะกิจกรรมที่บันทึกไว้ ไม่นับโครงการที่ไม่มีแผนกิจกรรม',
 'CSV includes all projects in the selected period and site, before table filters, using this saved dashboard state.':'CSV รวมทุกโครงการในช่วงเวลาและไซต์ที่เลือก ก่อนใช้ตัวกรองตาราง โดยใช้ข้อมูลชุดเดียวกับหน้าสรุปนี้',
 'Retry loading workspace':'ลองโหลดข้อมูลอีกครั้ง',
 'Project could not load':'โหลดโครงการไม่สำเร็จ',
 'Use Retry loading workspace above. Your saved records have not been changed.':'กดลองโหลดข้อมูลอีกครั้งด้านบน ข้อมูลที่บันทึกไว้ยังไม่ถูกเปลี่ยนแปลง',
 'Review blocker':'ตรวจสิ่งที่ทำให้งานหยุด',
 'Review replacement entry':'ตรวจรายการเปลี่ยนอะไหล่',
 'Work recorded':'บันทึกผลแล้ว',
 'Choose an engineer':'เลือกวิศวกรผู้รับงาน',
 'Loading eligible engineers…':'กำลังโหลดวิศวกรที่มีสิทธิ์รับงาน…',
 'No eligible engineers. Ask the team lead to update project and machine access.':'ไม่มีวิศวกรที่มีสิทธิ์รับงาน ให้หัวหน้าทีมปรับสิทธิ์โครงการและเครื่องจักร',
 'Could not load engineers. Try again.':'โหลดรายชื่อวิศวกรไม่สำเร็จ กรุณาลองอีกครั้ง',
 'Retry engineer list':'โหลดรายชื่อวิศวกรอีกครั้ง',
 'Critical issue':'ปัญหาระดับวิกฤต',
 'Due':'กำหนดติดตาม'
});
patterns.push([/^(\d+) \/ (\d+) dated finishes on time · (\d+) missing finish date$/,m=>m[1]+' / '+m[2]+' โครงการเสร็จตรงเวลา · '+m[3]+' โครงการไม่มีวันที่เสร็จ']);
