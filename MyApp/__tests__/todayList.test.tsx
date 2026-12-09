/**
 * Home's "Today" list: each goal with its daily habits to tick, a goal done
 * for today shrunk to one line, and a "more habits" link past the limit.
 */
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { Provider } from 'react-redux';
import { store } from '../src/app/store';
import { TodayGoals } from '../src/modules/routines/TodayList';
import type { AgendaGroup } from '../src/modules/routines/routinesApi';

jest.mock('../src/notifications', () => ({ initNotifications: jest.fn().mockResolvedValue(undefined) }));
jest.mock('@ant-design/react-native/lib/toast', () => ({ success: jest.fn(), fail: jest.fn(), info: jest.fn() }));

function habit(id: string, title: string, done = false) {
  return { action: { id, title, is_required: true } as AgendaGroup['items'][number]['action'], is_completed: done, completed_at: null };
}

function goal(id: string, name: string, items: ReturnType<typeof habit>[]): AgendaGroup {
  return {
    track: { id, name, icon: null, color: null },
    items,
    required: items.length,
    completed: items.filter(i => i.is_completed).length,
  };
}

function texts(tree: ReactTestRenderer.ReactTestRenderer) {
  return tree.root.findAllByType(Text).map(n => [n.props.children].flat().join(''));
}

it('lists unfinished goals first with their habits, and folds a finished goal into one line', async () => {
  const groups = [
    goal('g1', 'Read more', [habit('a1', 'Read 10 pages', true)]),
    goal('g2', 'Get fit', [habit('a2', 'Walk 20 minutes'), habit('a3', 'Drink 2 L water', true)]),
  ];
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <Provider store={store}>
        <TodayGoals groups={groups} onOpenGoal={jest.fn()} onSeeAll={jest.fn()} />
      </Provider>,
    );
  });
  const shown = texts(tree);
  expect(shown.indexOf('Get fit')).toBeLessThan(shown.indexOf('Read more'));
  expect(shown).toEqual(expect.arrayContaining(['Walk 20 minutes', 'Drink 2 L water', '1/2', 'Done today ✓']));
  // The finished goal's habit isn't listed again.
  expect(shown).not.toContain('Read 10 pages');
});

it('shows at most eight habits, then a link to the rest', async () => {
  const items = Array.from({ length: 11 }, (_, i) => habit(`a${i}`, `Habit ${i + 1}`));
  const onSeeAll = jest.fn();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <Provider store={store}>
        <TodayGoals groups={[goal('g', 'Big goal', items)]} onOpenGoal={jest.fn()} onSeeAll={onSeeAll} />
      </Provider>,
    );
  });
  const shown = texts(tree);
  expect(shown).toContain('Habit 8');
  expect(shown).not.toContain('Habit 9');
  expect(shown).toContain('3 more habits');
});
