import mongoose from 'mongoose';

export const DEAL_STAGES = ['Lead', 'Contacted', 'Negotiation', 'Won', 'Lost'];

const dealSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
      required: [true, 'A contact is required for a deal'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Deal title is required'],
      trim: true,
      minlength: [2, 'Deal title must be at least 2 characters'],
      maxlength: [120, 'Deal title cannot exceed 120 characters'],
    },
    value: {
      type: Number,
      default: 0,
      min: [0, 'Deal value cannot be negative'],
    },
    stage: {
      type: String,
      enum: {
        values: DEAL_STAGES,
        message: `Stage must be one of: ${DEAL_STAGES.join(', ')}`,
      },
      default: 'Lead',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Deal = mongoose.model('Deal', dealSchema);
export default Deal;
