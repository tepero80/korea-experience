import assert from 'node:assert/strict';
import test from 'node:test';
import { castMember, crewFragment, questions, readCrew } from '../lib/debut';

const first = [0, 0, 0, 0, 0];

test('five choices unlock a fictional stage pass, never a serialization of the answers', () => {
  assert.equal(questions.length, 5);
  const star = castMember(first, []);
  assert.deepEqual(star, {
    id: 'a',
    name: 'NUVAE',
    hangul: '뉴베이',
    role: 'Main vocal',
    concept: 'Moonlit pop',
    group: 'LUNALOOP',
  });
  assert.equal(crewFragment([star]), '#crew=a');
  assert.equal(castMember([0, 0, 1, 0, 0], []).id, 'a');
  assert.notEqual(castMember([1, 1, 1, 1, 1], []).id, 'a');
});

test('every possible five-tap path produces one of 16 complete, shareable profiles', () => {
  const names = new Set<string>();
  const paths = questions.reduce<number[][]>(
    (paths, question) =>
      paths.flatMap((path) => question.options.map((_, index) => [...path, index])),
    [[]],
  );
  assert.equal(paths.length, 1024);
  for (const path of paths) {
    const member = castMember(path, []);
    assert.match(member.hangul, /^[가-힣]+$/);
    assert.match(crewFragment([member]), /^#crew=[a-p]$/);
    assert.deepEqual(readCrew(crewFragment([member])), [member]);
    names.add(member.name);
  }
  assert.equal(names.size, 16);
});

test('identical picks fill distinct positions in order without replacing the inviter', () => {
  const crew = readCrew('#crew=a');
  for (const next of ['b', 'c', 'd']) {
    const member = castMember(first, crew);
    assert.equal(member.id, next);
    crew.push(member);
    assert.deepEqual(readCrew(crewFragment(crew)), crew);
  }
  assert.equal(crewFragment(crew), '#crew=abcd');
  assert.equal(new Set(crew.map((member) => member.role)).size, 4);
  assert.throws(() => castMember(first, crew));
});

test('a mixed-concept lineup keeps the first member’s group across handoffs', () => {
  const invitation = readCrew('#crew=a');
  const guest = castMember([1, 1, 1, 1, 1], invitation);
  assert.notEqual(guest.concept, 'Moonlit pop');
  assert.equal(guest.group, 'LUNALOOP');
  assert.deepEqual(readCrew(crewFragment([...invitation, guest])), [...invitation, guest]);
  assert.equal(invitation.length, 1);
});

test('only exact fragments with up to four distinct catalog positions are invitations', () => {
  for (const hash of [
    '',
    '#crew=',
    '#crew=q',
    '#crew=A',
    '#crew=abcde',
    '#crew=aa',
    '#crew=ae',
    '#crew=%61',
    '#crew=a&name=guest',
    '#crew=a#b',
    '#crew=a ',
    '#crew=<script>',
    '#crew=a\n',
    '?crew=a',
    '#other=a',
    '#crew=' + 'a'.repeat(10_000),
  ]) {
    assert.deepEqual(readCrew(hash), [], JSON.stringify(hash.slice(0, 64)));
  }
});
