import type { Topic } from './types';

export const TOPIC_LABELS: Record<Topic, string> = {
  world: 'World',
  politics: 'Politics',
  business: 'Business',
  tech: 'Tech',
  science: 'Science',
  health: 'Health',
  sports: 'Sports',
  entertainment: 'Entertainment',
};

export const TOPIC_COLORS: Record<Topic, string> = {
  world: '#2F6FEB',
  politics: '#8E44AD',
  business: '#16A085',
  tech: '#E67E22',
  science: '#00A3BF',
  health: '#D6336C',
  sports: '#2B9348',
  entertainment: '#C2410C',
};
