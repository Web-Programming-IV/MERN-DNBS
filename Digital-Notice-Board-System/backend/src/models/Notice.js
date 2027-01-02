import mongoose from 'mongoose';
import { DEPARTMENTS } from './User.js';

export const NOTICE_CATEGORIES = [
  'Academic',
  'Examination',
  'Events',
  'Holidays',
  'Department',
  'General',
];

export const NOTICE_STATUSES = ['Draft', 'Published'];
export const NOTICE_PRIORITIES = ['Normal', 'Important', 'Urgent'];

const noticeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Notice title is required.'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters.'],
      maxlength: [140, 'Title cannot exceed 140 characters.'],
    },
    description: {
      type: String,
      required: [true, 'Notice description is required.'],
      trim: true,
      minlength: [5, 'Description must be at least 5 characters.'],
      maxlength: [10000, 'Description cannot exceed 10000 characters.'],
    },
    category: {
      type: String,
      required: [true, 'Category is required.'],
      enum: {
        values: NOTICE_CATEGORIES,
        message: 'Category must be Academic, Examination, Events, Holidays, Department, or General.',
      },
      default: 'Academic',
    },
    department: {
      type: String,
      required: [true, 'Target department is required.'],
      enum: {
        values: DEPARTMENTS,
        message: 'Choose a valid department.',
      },
      default: 'All Departments',
      index: true,
    },
    priority: {
      type: String,
      enum: {
        values: NOTICE_PRIORITIES,
        message: 'Priority must be Normal, Important, or Urgent.',
      },
      default: 'Normal',
    },
    pinned: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: {
        values: NOTICE_STATUSES,
        message: 'Status must be Draft or Published.',
      },
      default: 'Published',
      index: true,
    },
    publishAt: {
      type: Date,
      required: [true, 'Publishing date and time are required.'],
    },
    expiresAt: {
      type: Date,
      required: [true, 'Expiry date and time are required.'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

noticeSchema.virtual('lifecycleState').get(function computeLifecycleState() {
  if (this.status === 'Draft') return 'Draft';
  const now = new Date();
  if (this.publishAt && this.publishAt > now) return 'Scheduled';
  if (this.expiresAt && this.expiresAt <= now) return 'Expired';
  return 'Active';
});

noticeSchema.pre('validate', function validateDates(next) {
  if (this.publishAt && this.expiresAt && this.expiresAt <= this.publishAt) {
    this.invalidate('expiresAt', 'Expiry date must be later than the publishing date.');
  }
  next();
});

noticeSchema.index({ status: 1, publishAt: 1, expiresAt: 1 });
noticeSchema.index({ department: 1, category: 1, pinned: -1, publishAt: -1 });
noticeSchema.index({ priority: 1, status: 1, expiresAt: 1 });
noticeSchema.index({ createdBy: 1, createdAt: -1 });
noticeSchema.index({ createdAt: -1 });
noticeSchema.index(
  { title: 'text', description: 'text', category: 'text', department: 'text' },
  { name: 'notice_text_search', weights: { title: 10, category: 4, department: 3, description: 1 } }
);

export default mongoose.model('Notice', noticeSchema);
