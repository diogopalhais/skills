// A worked example of a mark for the Japanese flat style: a cup of tea, its steam and the morning sun.
// Numbers are cells. x goes right, y goes down, and the block is 6 x 6 cells.
export default ({ c, dot, part, tile }) => ({
  name: 'Cup',
  label: 'Cup',
  idea: 'A cup of tea, its steam and the morning sun',
  size: 6,
  layers: [
    [tile(0, 0, 2, 2, [2, 0, 0, 0]), c.cream], // steam: two quarter curves that turn in opposite directions
    [tile(2, 0, 2, 2, [0, 0, 2, 0]), c.cream],
    [dot(5, 1, 2), c.red], // the sun: the one part in a second colour
    [tile(0, 2, 4, 4, [0, 0, 2, 2]), c.green], // the cup
    [part([[4, 2], [6, 2, 1.5], [6, 5, 1.5], [4, 5], [4, 4], [5, 4, 0.5], [5, 3, 0.5], [4, 3]]), c.green], // the handle: open on the left, so it is one outline and not a hole
    [tile(4, 5, 2, 1), c.green], // the saucer
  ],
});
