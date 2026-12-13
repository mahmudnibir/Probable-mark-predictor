import type { ExamSettings } from '@/lib/calculator';

export type ExamType = 'MCQ' | 'Written' | 'MCQ+Written' | 'MCQ+Drawing';

export type AdmissionSystem = 'Cluster' | 'Individual' | 'National Common Test';

export type UniversityUnitPreset = {
  unit: string;
  total_marks: number | null;
  mcq_count: number | null;
  mcq_marks: number | null;
  negative_marking: number;
  exam_type: ExamType;
};

export type UniversityPreset = {
  id: string;
  name: string;
  short_name: string;
  admission_system: AdmissionSystem;
  shared_test_format?: boolean;
  units: UniversityUnitPreset[];
  universities?: string[];
};

export type AdmissionPresetDataset = {
  academic_session: string;
  country: string;
  universities: UniversityPreset[];
};

export const ADMISSION_PRESETS_2026_2027: AdmissionPresetDataset = {
  academic_session: '2026-2027',
  country: 'Bangladesh',
  universities: [
    {
      id: 'agri',
      name: 'Agricultural Universities Cluster',
      short_name: 'AGRI',
      admission_system: 'Cluster',
      units: [
        {
          unit: 'Agricultural Admission',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
      universities: [
        'Bangladesh Agricultural University',
        'Sher-e-Bangla Agricultural University',
        'Gazipur Agricultural University',
        'Patuakhali Science and Technology University',
        'Sylhet Agricultural University',
        'Chattogram Veterinary and Animal Sciences University',
        'Khulna Agricultural University',
        'Habiganj Agricultural University',
        'Kurigram Agricultural University',
      ],
    },
    {
      id: 'kuet',
      name: 'Khulna University of Engineering and Technology',
      short_name: 'KUET',
      admission_system: 'Individual',
      units: [
        {
          unit: 'Engineering',
          total_marks: 500,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'afmc',
      name: 'Armed Forces Medical College',
      short_name: 'AFMC',
      admission_system: 'Individual',
      units: [
        {
          unit: 'Medical',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'amc',
      name: 'Army Medical Colleges',
      short_name: 'AMC',
      admission_system: 'Individual',
      units: [
        {
          unit: 'Medical',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'cuet',
      name: 'Chittagong University of Engineering and Technology',
      short_name: 'CUET',
      admission_system: 'Individual',
      units: [
        {
          unit: 'Ka',
          total_marks: 500,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'ruet',
      name: 'Rajshahi University of Engineering and Technology',
      short_name: 'RUET',
      admission_system: 'Individual',
      units: [
        {
          unit: 'Ka',
          total_marks: 400,
          mcq_count: 80,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'butex',
      name: 'Bangladesh University of Textiles',
      short_name: 'BUTEX',
      admission_system: 'Individual',
      units: [
        {
          unit: 'Engineering Admission',
          total_marks: 200,
          mcq_count: 0,
          mcq_marks: null,
          negative_marking: 0,
          exam_type: 'Written',
        },
      ],
    },
    {
      id: 'buet',
      name: 'Bangladesh University of Engineering and Technology',
      short_name: 'BUET',
      admission_system: 'Individual',
      units: [
        {
          unit: 'Ka',
          total_marks: 600,
          mcq_count: 0,
          mcq_marks: null,
          negative_marking: 0,
          exam_type: 'Written',
        },
      ],
    },
    {
      id: 'mist',
      name: 'Military Institute of Science and Technology',
      short_name: 'MIST',
      admission_system: 'Individual',
      units: [
        {
          unit: 'A',
          total_marks: 200,
          mcq_count: 0,
          mcq_marks: null,
          negative_marking: 0,
          exam_type: 'Written',
        },
        {
          unit: 'B',
          total_marks: 400,
          mcq_count: 0,
          mcq_marks: null,
          negative_marking: 0,
          exam_type: 'Written',
        },
        {
          unit: 'C',
          total_marks: 80,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
        {
          unit: 'D',
          total_marks: 200,
          mcq_count: 0,
          mcq_marks: null,
          negative_marking: 0,
          exam_type: 'Written',
        },
      ],
    },
    {
      id: 'bmu',
      name: 'Bangladesh Maritime University',
      short_name: 'BMU',
      admission_system: 'Individual',
      units: [
        {
          unit: 'FMGP',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'du',
      name: 'University of Dhaka',
      short_name: 'DU',
      admission_system: 'Individual',
      units: [
        {
          unit: 'Science',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ+Written',
        },
        {
          unit: 'Arts, Law and Social Science',
          total_marks: null,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ+Written',
        },
        {
          unit: 'Business Studies',
          total_marks: null,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ+Written',
        },
        {
          unit: 'Fine Arts',
          total_marks: null,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ+Drawing',
        },
        {
          unit: 'IBA',
          total_marks: 120,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'Written',
        },
      ],
    },
    {
      id: 'aaub',
      name: 'Aviation and Aerospace University',
      short_name: 'AAUB',
      admission_system: 'Individual',
      units: [
        {
          unit: 'Undergraduate Admission',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ+Written',
        },
      ],
    },
    {
      id: 'bup',
      name: 'Bangladesh University of Professionals',
      short_name: 'BUP',
      admission_system: 'Individual',
      units: [
        {
          unit: 'FBS',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.5,
          exam_type: 'MCQ',
        },
        {
          unit: 'FASS',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.5,
          exam_type: 'MCQ',
        },
        {
          unit: 'FSSS',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.5,
          exam_type: 'MCQ',
        },
        {
          unit: 'FST',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.5,
          exam_type: 'MCQ',
        },
        {
          unit: 'FET',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.5,
          exam_type: 'MCQ',
        },
        {
          unit: 'FMS',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.5,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'medical',
      name: 'Medical and Dental Admission',
      short_name: 'MEDICAL',
      admission_system: 'National Common Test',
      units: [
        {
          unit: 'MBBS',
          total_marks: 100,
          mcq_count: 100,
          mcq_marks: 1,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
        {
          unit: 'BDS',
          total_marks: 100,
          mcq_count: 100,
          mcq_marks: 1,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'hstu',
      name: 'Hajee Mohammad Danesh Science and Technology University',
      short_name: 'HSTU',
      admission_system: 'Individual',
      units: [
        {
          unit: 'Undergraduate Admission',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'ju',
      name: 'Jahangirnagar University',
      short_name: 'JU',
      admission_system: 'Individual',
      units: [
        {
          unit: 'A',
          total_marks: 90,
          mcq_count: 80,
          mcq_marks: 1.125,
          negative_marking: 0.2,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'jnu',
      name: 'Jagannath University',
      short_name: 'JnU',
      admission_system: 'Individual',
      units: [
        {
          unit: 'A - Science',
          total_marks: 72,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'nu',
      name: 'National University',
      short_name: 'NU',
      admission_system: 'Individual',
      units: [
        {
          unit: 'A - Science',
          total_marks: 100,
          mcq_count: 100,
          mcq_marks: 1,
          negative_marking: 0,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'cu',
      name: 'University of Chittagong',
      short_name: 'CU',
      admission_system: 'Individual',
      units: [
        {
          unit: 'A - Science',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'cou',
      name: 'Comilla University',
      short_name: 'CoU',
      admission_system: 'Individual',
      units: [
        {
          unit: 'A',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'sust',
      name: 'Shahjalal University of Science and Technology',
      short_name: 'SUST',
      admission_system: 'Individual',
      units: [
        {
          unit: 'A1',
          total_marks: 80,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.2,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'gst',
      name: 'GST Cluster Universities',
      short_name: 'GST',
      admission_system: 'Cluster',
      shared_test_format: true,
      units: [
        {
          unit: 'A - Science',
          total_marks: 100,
          mcq_count: 100,
          mcq_marks: 1,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
      universities: [
        'Islamic University',
        'Mawlana Bhashani Science and Technology University',
        'Patuakhali Science and Technology University',
        'Noakhali Science and Technology University',
        'Jatiya Kabi Kazi Nazrul Islam University',
        'Jashore University of Science and Technology',
        'Pabna University of Science and Technology',
        'Begum Rokeya University',
        'Gopalganj Science and Technology University',
        'University of Barishal',
        'Rangamati Science and Technology University',
        'Rabindra University',
        'University of Frontier Technology Bangladesh',
        'Netrokona University',
        'Jamalpur Science and Technology University',
        'Chandpur Science and Technology University',
        'Kishoreganj University',
        'Sunamganj Science and Technology University',
        'Pirojpur Science and Technology University',
        'Naogaon University',
        'Bogura University',
        'Thakurgaon University',
        'Meherpur University',
      ],
    },
    {
      id: 'nursing',
      name: 'Nursing Admission',
      short_name: 'NURSING',
      admission_system: 'National Common Test',
      units: [
        {
          unit: 'BSc in Nursing',
          total_marks: null,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0,
          exam_type: 'MCQ',
        },
        {
          unit: 'Diploma in Nursing Science and Midwifery',
          total_marks: null,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0,
          exam_type: 'MCQ',
        },
        {
          unit: 'Diploma in Midwifery',
          total_marks: null,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'dcu',
      name: 'Dhaka Central University',
      short_name: 'DCU',
      admission_system: 'Individual',
      units: [
        {
          unit: 'Science',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
    },
    {
      id: 'iut',
      name: 'Islamic University of Technology',
      short_name: 'IUT',
      admission_system: 'Individual',
      units: [
        {
          unit: 'Undergraduate Admission',
          total_marks: 100,
          mcq_count: null,
          mcq_marks: null,
          negative_marking: 0.25,
          exam_type: 'MCQ',
        },
      ],
    },
  ],
};

export type ResolvedUnitPreset = {
  settingsPatch: Partial<ExamSettings>;
  notes: string[];
  isWrittenOnly: boolean;
};

export function resolveUnitPreset(unit: UniversityUnitPreset): ResolvedUnitPreset {
  const notes: string[] = [];
  const isWrittenOnly = unit.exam_type === 'Written';

  const settingsPatch: Partial<ExamSettings> = {
    negativeMark: unit.negative_marking,
    optionsPerQuestion: 4,
  };

  if (isWrittenOnly) {
    notes.push(
      `This unit uses a written exam format${
        unit.total_marks !== null ? ` (${unit.total_marks} total marks)` : ''
      }${unit.mcq_count === 0 ? ' with 0 MCQs' : ''}. Option-elimination MCQ prediction does not directly apply unless you enter custom MCQ practice numbers below.`
    );
    return {
      settingsPatch,
      notes,
      isWrittenOnly: true,
    };
  }

  if (unit.mcq_count !== null && unit.mcq_count > 0 && unit.mcq_marks !== null && unit.mcq_marks > 0) {
    settingsPatch.totalQuestions = unit.mcq_count;
    settingsPatch.marksPerQuestion = unit.mcq_marks;
  } else if (unit.mcq_count !== null && unit.mcq_count > 0 && unit.total_marks !== null) {
    const inferredMarks = Number((unit.total_marks / unit.mcq_count).toFixed(4));
    settingsPatch.totalQuestions = unit.mcq_count;
    settingsPatch.marksPerQuestion = inferredMarks;
    notes.push(
      `Marks per question (${inferredMarks}) calculated from ${unit.total_marks} total marks ÷ ${unit.mcq_count} MCQs. Adjust below if section weights differ.`
    );
  } else if (unit.exam_type === 'MCQ' && unit.total_marks !== null && unit.total_marks <= 120) {
    settingsPatch.totalQuestions = unit.total_marks;
    settingsPatch.marksPerQuestion = 1;
    notes.push(
      `Total marks (${unit.total_marks}) and negative mark (-${unit.negative_marking}) are specified, while exact MCQ count and marks per question are not listed. Defaulted to ${unit.total_marks} MCQs × 1 mark — adjust below if needed.`
    );
  } else if (unit.exam_type === 'MCQ' && unit.total_marks !== null && unit.total_marks > 120) {
    notes.push(
      `Total marks (${unit.total_marks}) and negative mark (-${unit.negative_marking}) are specified, while exact MCQ count and marks per question are not listed. Please set your MCQ count and marks per question below.`
    );
  } else {
    notes.push(
      `${unit.exam_type} format${
        unit.total_marks !== null ? ` (${unit.total_marks} total marks)` : ''
      }. Negative mark (-${unit.negative_marking}) applied — please verify your MCQ count and marks per question below.`
    );
  }

  return {
    settingsPatch,
    notes,
    isWrittenOnly: false,
  };
}
