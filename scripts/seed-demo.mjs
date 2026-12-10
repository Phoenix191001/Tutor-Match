// Demo data for TutorMatch. Run locally:  npm run seed:demo        (add --reset to remove demo users)
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local. The service-role key
// stays on your machine: never commit it, never set it on Vercel, never import this file from app code.
import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

config({ path: '.env.local' });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}
const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
const DOMAIN = '@tutormatch.demo';
const PASSWORD = 'Demo@12345';

const TUTORS = [
  { name: 'Ayesha Khan', city: 'Lahore', country: 'Pakistan', tz: 'Asia/Karachi', fee: 1500, cur: 'PKR', mode: 'both', years: 6, subjects: ['Mathematics', 'Physics'], levels: ['matric', 'o_level', 'a_level'], status: 'verified', headline: 'Cambridge-trained Maths & Physics tutor', area: 'Gulberg, Lahore' },
  { name: 'Bilal Ahmed', city: 'Karachi', country: 'Pakistan', tz: 'Asia/Karachi', fee: 1200, cur: 'PKR', mode: 'online', years: 4, subjects: ['Computer Science', 'Programming'], levels: ['intermediate', 'undergraduate'], status: 'verified', headline: 'Software engineer teaching programming from scratch', area: null },
  { name: 'Sana Malik', city: 'Islamabad', country: 'Pakistan', tz: 'Asia/Karachi', fee: 2000, cur: 'PKR', mode: 'both', years: 9, subjects: ['English', 'IELTS Preparation'], levels: ['a_level', 'professional'], status: 'verified', headline: 'IELTS 8.5 coach with 9 years of experience', area: 'F-7, Islamabad' },
  { name: 'Hamza Tariq', city: 'Lahore', country: 'Pakistan', tz: 'Asia/Karachi', fee: 900, cur: 'PKR', mode: 'in_person', years: 2, subjects: ['Chemistry', 'Biology'], levels: ['matric', 'intermediate'], status: 'pending', headline: 'MDCAT-focused science tutor', area: 'DHA, Lahore' },
  { name: 'Fatima Noor', city: 'Karachi', country: 'Pakistan', tz: 'Asia/Karachi', fee: 1000, cur: 'PKR', mode: 'both', years: 5, subjects: ['Urdu', 'Islamiyat', 'Pakistan Studies'], levels: ['primary', 'middle', 'matric'], status: 'verified', headline: 'Patient teacher for primary and middle school', area: 'Clifton, Karachi' },
  { name: 'Omar Siddiqui', city: 'Dubai', country: 'United Arab Emirates', tz: 'Asia/Dubai', fee: 90, cur: 'AED', mode: 'both', years: 8, subjects: ['Mathematics', 'Statistics', 'Data Science'], levels: ['a_level', 'undergraduate', 'postgraduate'], status: 'verified', headline: 'Data scientist and university lecturer', area: 'Dubai Marina' },
  { name: 'Emily Carter', city: 'London', country: 'United Kingdom', tz: 'Europe/London', fee: 35, cur: 'GBP', mode: 'online', years: 7, subjects: ['English', 'SAT Preparation'], levels: ['o_level', 'a_level', 'professional'], status: 'verified', headline: 'Online English and SAT tutor, ex-teacher', area: null },
  { name: 'Daniyal Raza', city: 'Toronto', country: 'Canada', tz: 'America/Toronto', fee: 40, cur: 'USD', mode: 'online', years: 3, subjects: ['Web Development', 'Programming'], levels: ['undergraduate', 'professional'], status: 'unsubmitted', headline: 'Full-stack developer helping students ship projects', area: null },
  { name: 'Hira Javed', city: 'Lahore', country: 'Pakistan', tz: 'Asia/Karachi', fee: 1800, cur: 'PKR', mode: 'online', years: 6, subjects: ['Economics', 'Accounting', 'Business Studies'], levels: ['o_level', 'a_level'], status: 'verified', headline: 'ACCA-qualified business and accounts tutor', area: null },
  { name: 'Usman Ghani', city: 'Rawalpindi', country: 'Pakistan', tz: 'Asia/Karachi', fee: 800, cur: 'PKR', mode: 'in_person', years: 1, subjects: ['Mathematics', 'General Science'], levels: ['primary', 'middle'], status: 'unsubmitted', headline: 'University student tutoring young learners', area: 'Satellite Town, Rawalpindi' },
];
const STUDENTS = [
  { name: 'Zara Hussain', role: 'student', city: 'Lahore', country: 'Pakistan' },
  { name: 'Mr. Imran Sheikh', role: 'parent', city: 'Karachi', country: 'Pakistan' },
  { name: 'Ali Raza', role: 'student', city: 'Islamabad', country: 'Pakistan' },
];

const slug = (n) => n.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '');

async function findUser(email) {
  for (let page = 1; page < 20; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email === email);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function reset() {
  let removed = 0;
  for (let page = 1; page < 20; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    for (const u of data.users) {
      if (u.email?.endsWith(DOMAIN)) {
        await db.auth.admin.deleteUser(u.id);
        removed++;
      }
    }
    if (data.users.length < 200) break;
  }
  console.log(`Removed ${removed} demo users`);
}

async function createUser(email, meta) {
  const existing = await findUser(email);
  if (existing) return { id: existing.id, created: false };
  const { data, error } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: meta });
  if (error) throw error;
  return { id: data.user.id, created: true };
}

async function seed() {
  const { data: subjects, error } = await db.from('subjects').select('id,name');
  if (error) throw new Error(`Cannot read subjects (did you run supabase/schema.sql?): ${error.message}`);
  const subjectId = Object.fromEntries(subjects.map((s) => [s.name, s.id]));

  for (const t of TUTORS) {
    const email = `${slug(t.name)}${DOMAIN}`;
    const { id, created } = await createUser(email, { role: 'tutor', full_name: t.name, country: t.country, city: t.city });
    if (!created) { console.log(`skip ${email}`); continue; }
    await db.from('tutor_profiles').update({
      headline: t.headline,
      bio: `${t.headline}. I have ${t.years} years of teaching experience and focus on clear explanations, regular practice and exam technique. Lessons are tailored to each student's pace and goals.`,
      experience_years: t.years, hourly_fee: t.fee, currency: t.cur, levels: t.levels, teaching_mode: t.mode,
      country: t.country, city: t.city, service_area: t.area, timezone: t.tz, is_published: true,
    }).eq('tutor_id', id);
    const rows = t.subjects.filter((s) => subjectId[s]).map((s) => ({ tutor_id: id, subject_id: subjectId[s] }));
    if (rows.length) await db.from('tutor_subjects').insert(rows);
    const slots = [1, 2, 3, 4, 5].map((d) => ({ tutor_id: id, day_of_week: d, start_time: '17:00', end_time: '21:00' }))
      .concat([{ tutor_id: id, day_of_week: 6, start_time: '10:00', end_time: '16:00' }]);
    await db.from('availability_slots').insert(slots);
    if (t.status !== 'unsubmitted') {
      await db.from('verifications').update({
        status: t.status, submitted_at: new Date().toISOString(),
        reviewed_at: t.status === 'verified' ? new Date().toISOString() : null,
      }).eq('tutor_id', id);
    }
    console.log(`created tutor ${email}`);
  }

  for (const s of STUDENTS) {
    const email = `${slug(s.name)}${DOMAIN}`;
    const { created } = await createUser(email, { role: s.role, full_name: s.name, country: s.country, city: s.city });
    console.log(created ? `created ${s.role} ${email}` : `skip ${email}`);
  }
  console.log(`\nDone. Demo password for every demo account: ${PASSWORD}`);
  console.log('Example logins: ayesha.khan@tutormatch.demo (tutor), zara.hussain@tutormatch.demo (student)');
}

(process.argv.includes('--reset') ? reset() : seed()).catch((e) => { console.error(e); process.exit(1); });
