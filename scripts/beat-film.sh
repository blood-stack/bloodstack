set -eu
film=plans/prototype/beat/highlight.mp4
if grep -aq '^version https://git-lfs.github.com/spec/v1' "$film"; then
  curl -fsSL --retry 3 https://media.githubusercontent.com/media/blood-stack/beat/df6c195a661e424c1282c3c158150b6f3555f4f2/web/highlight.mp4 -o "$film"
fi
echo "c6967cbe53e068e0bb92ba8199150e6909e27ca3dfda936ce15f6f09e413a3f6  $film" | sha256sum -c -
