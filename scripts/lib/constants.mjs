export const KINDS = ['faq', 'guide', 'notice', 'essay'];
export const CATEGORIES = ['entrance', 'study', 'campus', 'life', 'policy', 'about'];
export const AUDIENCES = ['all', 'freshman', 'undergraduate', 'graduate'];
export const STATUSES = ['draft', 'reviewed', 'deprecated'];

export const REQUIRED_FIELDS = [
  'id',
  'title',
  'summary',
  'kind',
  'category',
  'tags',
  'audience',
  'updated_at',
  'status',
];

export const ALLOWED_FIELDS = [
  ...REQUIRED_FIELDS,
  'dept',
  'expires_at',
  'verified_by',
  'source_url',
  'source_title',
  'related',
  'draft',
];

// 每个 kind 必须具备的二级小节；数组内的多个名字表示「至少其一」
export const REQUIRED_SECTIONS = {
  faq: [['结论'], ['怎么办', '说明'], ['依据']],
  guide: [['结论'], ['怎么办', '说明'], ['依据']],
  notice: [['结论'], ['依据']],
  essay: [],
};

export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
